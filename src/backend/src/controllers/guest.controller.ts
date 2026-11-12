import { Request, Response } from 'express';
import { guestService } from '../services/guest.service';
import { sendSuccess } from '../utils/send-response';
import { ListGuestsQuery } from '../validators/guest.validators';
import { parseId } from '../utils/parse-id';
import { ApiError } from '../utils/api-error';

export const guestController = {
  async create(req: Request, res: Response) {
    const data = await guestService.create(req.body, req.user!.id);
    sendSuccess(res, { status: 201, message: 'Guest created', data });
  },

  async list(_req: Request, res: Response) {
    const { data, meta } = await guestService.findAll(res.locals.query as ListGuestsQuery);
    sendSuccess(res, { message: 'Guests retrieved', data, meta });
  },

  async getById(req: Request, res: Response) {
    const data = await guestService.findById(parseId(req.params.id));
    sendSuccess(res, { message: 'Guest retrieved', data });
  },

  async update(req: Request, res: Response) {
    const data = await guestService.update(parseId(req.params.id), req.body, req.user!.id);
    sendSuccess(res, { message: 'Guest updated', data });
  },

  async captureId(req: Request, res: Response) {
    if (!req.file) throw new ApiError(400, 'ID image file is required', 'VALIDATION_ERROR');
    const data = await guestService.captureIdDocument(
      parseId(req.params.id),
      {
        buffer: req.file.buffer,
        idType: req.body.idType,
        idCode: req.body.idCode,
      },
      req.user!.id,
    );
    sendSuccess(res, { message: 'Guest ID captured', data });
  },
};
