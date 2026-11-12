import { Request, Response } from 'express';
import { sendSuccess } from '../utils/send-response';
import { parseId } from '../utils/parse-id';
import { roomTypeService } from '../services/room-type.service';
import { amenityService } from '../services/amenity.service';
import {
  CreateAmenityInput,
  CreateRoomTypeInput,
  ListAmenitiesQuery,
  ListRoomTypesQuery,
  ReorderImagesInput,
  UpdateRoomTypeInput,
} from '../validators/room-type.validators';

export const roomTypeController = {
  async create(req: Request, res: Response) {
    const data = await roomTypeService.create(req.body as CreateRoomTypeInput, req.user!.id);
    sendSuccess(res, { status: 201, message: 'Room type created successfully', data });
  },

  async list(_req: Request, res: Response) {
    const { data, meta } = await roomTypeService.findAll(res.locals.query as ListRoomTypesQuery);
    sendSuccess(res, { message: 'Room types retrieved', data, meta });
  },

  async getByRef(req: Request, res: Response) {
    const data = await roomTypeService.findByRef(String(req.params.id));
    sendSuccess(res, { message: 'Room type retrieved', data });
  },

  async update(req: Request, res: Response) {
    const data = await roomTypeService.update(
      parseId(req.params.id),
      req.body as UpdateRoomTypeInput,
      req.user!.id,
    );
    sendSuccess(res, { message: 'Room type updated successfully', data });
  },

  async deactivate(req: Request, res: Response) {
    const data = await roomTypeService.setActive(parseId(req.params.id), false, req.user!.id);
    sendSuccess(res, { message: 'Room type deactivated successfully', data });
  },

  async activate(req: Request, res: Response) {
    const data = await roomTypeService.setActive(parseId(req.params.id), true, req.user!.id);
    sendSuccess(res, { message: 'Room type activated successfully', data });
  },

  async addImages(req: Request, res: Response) {
    const files = (req.files as Express.Multer.File[]) ?? [];
    const data = await roomTypeService.addImages(parseId(req.params.id), files, req.user!.id);
    sendSuccess(res, { status: 201, message: 'Images added', data });
  },

  async removeImage(req: Request, res: Response) {
    const data = await roomTypeService.removeImage(
      parseId(req.params.id),
      parseId(req.params.imageId),
      req.user!.id,
    );
    sendSuccess(res, { message: 'Image removed', data });
  },

  async reorderImages(req: Request, res: Response) {
    const { imageIds } = req.body as ReorderImagesInput;
    const data = await roomTypeService.reorderImages(parseId(req.params.id), imageIds);
    sendSuccess(res, { message: 'Images reordered', data });
  },

  async listAmenities(_req: Request, res: Response) {
    const data = await amenityService.findAll(res.locals.query as ListAmenitiesQuery);
    sendSuccess(res, { message: 'Amenities retrieved', data });
  },

  async createAmenity(req: Request, res: Response) {
    const data = await amenityService.create(req.body as CreateAmenityInput, req.user!.id);
    sendSuccess(res, { status: 201, message: 'Amenity created', data });
  },

  async deactivateAmenity(req: Request, res: Response) {
    const data = await amenityService.setActive(parseId(req.params.id), false, req.user!.id);
    sendSuccess(res, { message: 'Amenity deactivated', data });
  },
};
