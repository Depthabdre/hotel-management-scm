import { parseId } from '../utils/parse-id';
import { Request, Response } from 'express';
import { sendSuccess } from '../utils/send-response';
import { invoiceService } from '../services/invoice.service';
import { serializeInvoice } from '../serializers/invoice.serializer';
import { renderInvoicePdf } from '../services/invoice-pdf.service';
import { ListInvoicesQuery } from '../validators/invoice.validators';

export const invoiceController = {
  async generate(req: Request, res: Response) {
    const data = await invoiceService.generate(req.body, req.user!.id);
    sendSuccess(res, { status: 201, message: 'Invoice generated', data: serializeInvoice(data) });
  },

  async getById(req: Request, res: Response) {
    const data = await invoiceService.findById(parseId(req.params.id));
    sendSuccess(res, { message: 'Invoice retrieved', data: serializeInvoice(data) });
  },

  async list(_req: Request, res: Response) {
    const { data, meta } = await invoiceService.findAll(res.locals.query as ListInvoicesQuery);
    sendSuccess(res, { message: 'Invoices retrieved', data: data.map(serializeInvoice), meta });
  },

  async recordPayment(req: Request, res: Response) {
    const data = await invoiceService.recordPayment(parseId(req.params.id), req.body, req.user!.id);
    sendSuccess(res, { status: 201, message: 'Payment recorded', data: serializeInvoice(data) });
  },

  async void(req: Request, res: Response) {
    const data = await invoiceService.void(parseId(req.params.id), req.user!.id);
    sendSuccess(res, { message: 'Invoice voided', data: serializeInvoice(data) });
  },

  async pdf(req: Request, res: Response) {
    const invoice = await invoiceService.findById(parseId(req.params.id));
    const buffer = await renderInvoicePdf(invoice);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${invoice.number}.pdf"`);
    res.send(buffer);
  },
};
