import { Request, Response } from 'express';
import { housekeepingService } from '../services/housekeeping.service';
import { sendSuccess } from '../utils/send-response';
import { serializeTask } from '../serializers/housekeeping.serializer';
import { ListHousekeepingTasksQuery } from '../validators/housekeeping.validators';
import { parseId } from '../utils/parse-id';

export const housekeepingController = {
  async create(req: Request, res: Response) {
    const data = await housekeepingService.create(req.body, req.user!.id);
    sendSuccess(res, {
      status: 201,
      message: 'Housekeeping task created',
      data: serializeTask(data),
    });
  },

  async getById(req: Request, res: Response) {
    const data = await housekeepingService.findById(parseId(req.params.id));
    sendSuccess(res, { message: 'Housekeeping task retrieved', data: serializeTask(data) });
  },

  async list(req: Request, res: Response) {
    const { data, meta } = await housekeepingService.findAll(
      res.locals.query as ListHousekeepingTasksQuery,
    );
    sendSuccess(res, {
      message: 'Housekeeping tasks retrieved',
      data: data.map(serializeTask),
      meta,
    });
  },

  async updateStatus(req: Request, res: Response) {
    const data = await housekeepingService.updateStatus(
      parseId(req.params.id),
      req.body,
      req.user!.id,
    );
    sendSuccess(res, { message: 'Task status updated', data: serializeTask(data) });
  },

  async stats(_req: Request, res: Response) {
    const data = await housekeepingService.stats();
    sendSuccess(res, { message: 'Housekeeping stats retrieved', data });
  },
};
