import { Request, Response } from 'express';
import { auditService } from '../services/audit.service';
import { renderAuditPdf } from '../services/audit-pdf.service';
import { sendSuccess } from '../utils/send-response';
import { ListAuditQuery } from '../validators/audit.validators';
import { serializeAuditLog } from '../serializers/audit.serializer';

export const auditController = {
  async list(_req: Request, res: Response) {
    const { data, meta } = await auditService.findAll(res.locals.query as ListAuditQuery);
    sendSuccess(res, {
      message: 'Audit log retrieved',
      data: data.map(serializeAuditLog),
      meta,
    });
  },

  async pdf(_req: Request, res: Response) {
    const data = await auditService.findForExport(res.locals.query as ListAuditQuery);
    const buffer = await renderAuditPdf(data);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="audit-log.pdf"');
    res.send(buffer);
  },
};
