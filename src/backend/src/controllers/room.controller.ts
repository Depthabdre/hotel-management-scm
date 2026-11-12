import { Request, Response } from 'express';
import { roomService } from '../services/room.service';
import { sendSuccess } from '../utils/send-response';
import { availabilityQuery, ListRoomsQuery, PriceQuery } from '../validators/room.validators';
import { parseId } from '../utils/parse-id';

export const roomController = {
  async create(req: Request, res: Response) {
    const data = await roomService.create(req.body, req.user!.id);
    sendSuccess(res, { status: 201, message: 'Room created', data });
  },

  async list(_req: Request, res: Response) {
    const { data, meta } = await roomService.findAll(res.locals.query as ListRoomsQuery);
    sendSuccess(res, { message: 'Rooms retrieved', data, meta });
  },

  async getById(req: Request, res: Response) {
    const data = await roomService.findById(parseId(req.params.id));
    sendSuccess(res, { message: 'Room retrieved', data });
  },

  async update(req: Request, res: Response) {
    const data = await roomService.update(parseId(req.params.id), req.body, req.user!.id);
    sendSuccess(res, { message: 'Room updated', data });
  },

  async deactivate(req: Request, res: Response) {
    const data = await roomService.deactivate(parseId(req.params.id), req.user!.id);
    sendSuccess(res, { message: 'Room deactivated', data });
  },

  async availability(_req: Request, res: Response) {
    const { from, to, roomTypeId, capacity, page, limit } = (res.locals.query ??
      {}) as availabilityQuery;
    const { data, meta } = await roomService.availableForStay({
      from,
      to,
      roomTypeId,
      capacity,
      page,
      limit,
    });
    sendSuccess(res, { message: 'Available rooms retrieved', data, meta });
  },

  async price(req: Request, res: Response) {
    const { from, to } = res.locals.query as PriceQuery;
    const data = await roomService.priceForStay(parseId(req.params.id), from, to);
    sendSuccess(res, { message: 'Price calculated', data });
  },

  async stats(_req: Request, res: Response) {
    const data = await roomService.stats();
    sendSuccess(res, { message: 'Room stats retrieved', data });
  },
};
