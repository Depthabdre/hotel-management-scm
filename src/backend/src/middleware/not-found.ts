import { Request, Response } from 'express';
import { errorLogService } from '../services/error-log.service';

export function notFound(req: Request, res: Response) {
  void errorLogService.record(req, 404, 'NOT_FOUND', 'Not Found');
  res.status(404).json({
    status: 'error',
    message: 'Not Found',
    code: 'NOT_FOUND',
  });
}
