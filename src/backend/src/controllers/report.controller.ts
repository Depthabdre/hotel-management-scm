import { Request, Response } from 'express';
import { reportService } from '../services/report.service';
import { renderReportPdf } from '../services/report-pdf.service';
import { sendSuccess } from '../utils/send-response';
import {
  ReportHourlySeriesQuery,
  ReportPdfQuery,
  ReportRangeQuery,
  ReportSeriesQuery,
} from '../validators/report.validators';

export const reportController = {
  async summary(_req: Request, res: Response) {
    const data = await reportService.summary(res.locals.query as ReportRangeQuery);
    sendSuccess(res, { message: 'Report summary retrieved', data });
  },

  async occupancy(_req: Request, res: Response) {
    const data = await reportService.occupancySeries(res.locals.query as ReportSeriesQuery);
    sendSuccess(res, { message: 'Occupancy series retrieved', data });
  },

  async revenue(_req: Request, res: Response) {
    const data = await reportService.revenueSeries(res.locals.query as ReportSeriesQuery);
    sendSuccess(res, { message: 'Revenue series retrieved', data });
  },

  async staffPerformance(_req: Request, res: Response) {
    const data = await reportService.staffPerformance(res.locals.query as ReportRangeQuery);
    sendSuccess(res, { message: 'Staff performance retrieved', data });
  },

  async invoiceSummary(_req: Request, res: Response) {
    const data = await reportService.invoiceSummary(res.locals.query as ReportRangeQuery);
    sendSuccess(res, { message: 'Invoice summary retrieved', data });
  },

  async reservationsBySource(_req: Request, res: Response) {
    const data = await reportService.reservationsBySource(res.locals.query as ReportRangeQuery);
    sendSuccess(res, { message: 'Reservations by source retrieved', data });
  },

  async staffStatus(_req: Request, res: Response) {
    const data = await reportService.staffStatus();
    sendSuccess(res, { message: 'Staff status retrieved', data });
  },

  async roomStatusDistribution(_req: Request, res: Response) {
    const data = await reportService.roomStatusDistribution();
    sendSuccess(res, { message: 'Room status distribution retrieved', data });
  },

  async revenueByService(_req: Request, res: Response) {
    const data = await reportService.revenueByService(res.locals.query as ReportHourlySeriesQuery);
    sendSuccess(res, { message: 'Revenue by service retrieved', data });
  },

  async revParVsAdr(_req: Request, res: Response) {
    const data = await reportService.revParVsAdr(res.locals.query as ReportHourlySeriesQuery);
    sendSuccess(res, { message: 'RevPAR and ADR series retrieved', data });
  },

  async housekeepingCompletion(_req: Request, res: Response) {
    const data = await reportService.housekeepingCompletion(res.locals.query as ReportRangeQuery);
    sendSuccess(res, { message: 'Housekeeping completion retrieved', data });
  },

  async guestSatisfaction(_req: Request, res: Response) {
    const data = await reportService.guestSatisfaction(res.locals.query as ReportRangeQuery);
    sendSuccess(res, { message: 'Guest satisfaction retrieved', data });
  },

  async pdf(_req: Request, res: Response) {
    const data = await reportService.pdfReport(res.locals.query as ReportPdfQuery);
    const buffer = await renderReportPdf(data);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="report-${data.from}-to-${data.to}.pdf"`,
    );
    res.send(buffer);
  },
};
