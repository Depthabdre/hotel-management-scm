import { Request, Response } from 'express';
import { sendSuccess } from '../utils/send-response';
import { errorLogService } from '../services/error-log.service';
import { ListSystemLogsQuery, SystemLogSummaryQuery } from '../validators/system-log.validators';

export const systemLogController = {
  async summary(_req: Request, res: Response) {
    const data = await errorLogService.summary(res.locals.query as SystemLogSummaryQuery);
    sendSuccess(res, { message: 'System log summary retrieved', data });
  },

  async list(_req: Request, res: Response) {
    const { data, meta } = await errorLogService.findAll(res.locals.query as ListSystemLogsQuery);
    sendSuccess(res, { message: 'System logs retrieved', data, meta });
  },
};
