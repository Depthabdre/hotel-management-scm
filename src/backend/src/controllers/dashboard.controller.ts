import { Request, Response } from 'express';
import { sendSuccess } from '../utils/send-response';
import { dashboardService } from '../services/dashboard.service';

export const dashboardController = {
  async get(req: Request, res: Response) {
    const data = await dashboardService.getDashboard(req.user!);
    sendSuccess(res, { message: 'Dashboard retrieved', data });
  },
};
