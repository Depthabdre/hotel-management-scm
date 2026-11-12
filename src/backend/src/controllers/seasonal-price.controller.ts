import { Request, Response } from 'express';
import { seasonalPriceService } from '../services/seasonal-price.service';
import { sendSuccess } from '../utils/send-response';
import { ListSeasonalPricesQuery } from '../validators/seasonal-price.validators';
import { parseId } from '../utils/parse-id';
import { serializeSeasonalPrice } from '../serializers/seasonal-price.serializer';

export const seasonalPriceController = {
  async create(req: Request, res: Response) {
    const data = await seasonalPriceService.create(req.body, req.user!.id);
    sendSuccess(res, {
      status: 201,
      message: 'Seasonal price created',
      data: serializeSeasonalPrice(data),
    });
  },

  async list(_req: Request, res: Response) {
    const { data, meta } = await seasonalPriceService.findAll(
      res.locals.query as ListSeasonalPricesQuery,
    );
    sendSuccess(res, {
      message: 'Seasonal prices retrieved',
      data: data.map(serializeSeasonalPrice),
      meta,
    });
  },

  async getById(req: Request, res: Response) {
    const data = await seasonalPriceService.findById(parseId(req.params.id));
    sendSuccess(res, { message: 'Seasonal price retrieved', data: serializeSeasonalPrice(data) });
  },

  async update(req: Request, res: Response) {
    const data = await seasonalPriceService.update(parseId(req.params.id), req.body, req.user!.id);
    sendSuccess(res, { message: 'Seasonal price updated', data: serializeSeasonalPrice(data) });
  },

  async remove(req: Request, res: Response) {
    await seasonalPriceService.remove(parseId(req.params.id), req.user!.id);
    sendSuccess(res, { message: 'Seasonal price removed', data: {} });
  },
};
