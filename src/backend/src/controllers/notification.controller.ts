import { Request, Response } from 'express';
import { notificationService } from '../services/notification.service';
import { sendSuccess } from '../utils/send-response';
import { parseId } from '../utils/parse-id';
import { ListNotificationsQuery } from '../validators/notification.validators';

export const notificationController = {
  async list(req: Request, res: Response) {
    const { data, meta } = await notificationService.findAll(
      req.user!.id,
      res.locals.query as ListNotificationsQuery,
    );
    sendSuccess(res, { message: 'Notifications retrieved', data, meta });
  },

  async unreadCount(req: Request, res: Response) {
    const unread = await notificationService.unreadCount(req.user!.id);
    sendSuccess(res, { message: 'Unread count retrieved', data: { unread } });
  },

  async markRead(req: Request, res: Response) {
    const data = await notificationService.markRead(parseId(req.params.id), req.user!.id);
    sendSuccess(res, { message: 'Notification marked read', data });
  },

  async markAllRead(req: Request, res: Response) {
    const data = await notificationService.markAllRead(req.user!.id);
    sendSuccess(res, { message: 'All notifications marked read', data });
  },
};
