import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate, validateQuery } from '../middleware/validate';
import { uploadRoomTypeImages } from '../middleware/upload';
import { asyncHandler } from '../utils/async-handler';
import { roomTypeController } from '../controllers/room-type.controller';
import {
  createAmenitySchema,
  createRoomTypeSchema,
  listAmenitiesQuerySchema,
  listRoomTypesQuerySchema,
  reorderImagesSchema,
  updateRoomTypeSchema,
} from '../validators/room-type.validators';

const router = Router();
const manage = authorize(Role.OWNER, Role.MANAGER, Role.ADMIN);

/**
 * @openapi
 * /room-types:
 *   get:
 *     tags: [Room types]
 *     summary: List room types with their gallery and room counts
 *     description: >
 *       A room type owns the price, capacity, amenities and gallery. A room is only a physical
 *       unit with a number, a floor and a status. currentPrice reflects the seasonal price in
 *       force today and falls back to basePrice.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: search, schema: { type: string }, description: Matches name or description }
 *       - { in: query, name: includeInactive, schema: { type: boolean, default: false } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: Paginated room types newest first }
 *       401: { description: Unauthorized }
 */
router.get(
  '/',
  authenticate,
  validateQuery(listRoomTypesQuerySchema),
  asyncHandler(roomTypeController.list),
);

/**
 * @openapi
 * /room-types/amenities:
 *   get:
 *     tags: [Room types]
 *     summary: The shared amenity catalogue used by the picker
 *     description: >
 *       Each amenity carries a Lucide icon name. Free text is accepted when saving a room type
 *       and joins this catalogue automatically under a derived key.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: search, schema: { type: string } }
 *       - { in: query, name: includeInactive, schema: { type: boolean, default: false } }
 *     responses:
 *       200: { description: Amenities sorted by label }
 */
router.get(
  '/amenities',
  authenticate,
  validateQuery(listAmenitiesQuerySchema),
  asyncHandler(roomTypeController.listAmenities),
);

/**
 * @openapi
 * /room-types/amenities:
 *   post:
 *     tags: [Room types]
 *     summary: Add an amenity to the catalogue
 *     description: The key is derived from the label, so callers never supply one.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [label, icon]
 *             properties:
 *               label: { type: string, example: Coffee machine }
 *               icon: { type: string, example: coffee, description: Lucide icon name }
 *     responses:
 *       201: { description: Amenity created }
 *       409: { description: AMENITY_EXISTS }
 */
router.post(
  '/amenities',
  authenticate,
  manage,
  validate(createAmenitySchema),
  asyncHandler(roomTypeController.createAmenity),
);

/**
 * @openapi
 * /room-types/amenities/{id}:
 *   delete:
 *     tags: [Room types]
 *     summary: Deactivate an amenity
 *     description: Soft delete, so keys already stored on a room type never dangle.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: Amenity deactivated }
 */
router.delete(
  '/amenities/:id',
  authenticate,
  manage,
  asyncHandler(roomTypeController.deactivateAmenity),
);

/**
 * @openapi
 * /room-types:
 *   post:
 *     tags: [Room types]
 *     summary: Create a room type
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, basePrice, capacity]
 *             properties:
 *               name: { type: string, example: Deluxe Room }
 *               code: { type: string, example: DELUXE, description: Derived from the name when omitted }
 *               description: { type: string }
 *               basePrice: { type: number, example: 4000 }
 *               capacity: { type: integer, example: 2 }
 *               amenities:
 *                 type: array
 *                 items: { type: string }
 *                 description: Catalogue keys or free text
 *               images:
 *                 type: array
 *                 description: Uploaded through /upload/image first
 *                 items:
 *                   type: object
 *                   properties:
 *                     url: { type: string }
 *                     caption: { type: string }
 *                     isCover: { type: boolean }
 *     responses:
 *       201: { description: Room type created }
 *       400: { description: VALIDATION_ERROR }
 *       409: { description: ROOM_TYPE_ALREADY_EXISTS }
 */
router.post(
  '/',
  authenticate,
  manage,
  validate(createRoomTypeSchema),
  asyncHandler(roomTypeController.create),
);

/**
 * @openapi
 * /room-types/{id}:
 *   get:
 *     tags: [Room types]
 *     summary: One room type by id or code
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string }, description: Numeric id or code such as DELUXE }
 *     responses:
 *       200: { description: Room type }
 *       404: { description: ROOM_TYPE_NOT_FOUND }
 */
router.get('/:id', authenticate, asyncHandler(roomTypeController.getByRef));

/**
 * @openapi
 * /room-types/{id}:
 *   patch:
 *     tags: [Room types]
 *     summary: Update a room type
 *     description: Changing the base price or capacity applies to every room of this type.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               code: { type: string }
 *               description: { type: string }
 *               basePrice: { type: number }
 *               capacity: { type: integer }
 *               amenities: { type: array, items: { type: string } }
 *               images:
 *                 type: array
 *                 description: Replaces the whole gallery when sent. Omit it to leave the gallery alone
 *                 items:
 *                   type: object
 *                   properties:
 *                     url: { type: string }
 *                     caption: { type: string }
 *                     isCover: { type: boolean }
 *               active: { type: boolean }
 *     responses:
 *       200: { description: Room type updated }
 *       400: { description: VALIDATION_ERROR }
 *       404: { description: ROOM_TYPE_NOT_FOUND }
 *       409: { description: ROOM_TYPE_ALREADY_EXISTS }
 */
router.patch(
  '/:id',
  authenticate,
  manage,
  validate(updateRoomTypeSchema),
  asyncHandler(roomTypeController.update),
);

/**
 * @openapi
 * /room-types/{id}:
 *   delete:
 *     tags: [Room types]
 *     summary: Deactivate a room type
 *     description: >
 *       Soft delete. Rooms of a deactivated type keep their own active flag but stop appearing
 *       in availability, so reactivating the type restores exactly what was bookable before.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: Room type deactivated }
 *       404: { description: ROOM_TYPE_NOT_FOUND }
 */
router.delete('/:id', authenticate, manage, asyncHandler(roomTypeController.deactivate));

/**
 * @openapi
 * /room-types/{id}/activate:
 *   post:
 *     tags: [Room types]
 *     summary: Reactivate a room type
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: Room type activated }
 */
router.post('/:id/activate', authenticate, manage, asyncHandler(roomTypeController.activate));

/**
 * @openapi
 * /room-types/{id}/images:
 *   post:
 *     tags: [Room types]
 *     summary: Upload gallery images straight onto a room type
 *     description: >
 *       Multipart with a files field and up to ten images of 10MB each. Images are appended to
 *       the end of the gallery and the very first one becomes the cover. An alternative to
 *       uploading through /upload/image and sending the urls.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               files:
 *                 type: array
 *                 items: { type: string, format: binary }
 *     responses:
 *       201: { description: Images added and the type returned with its gallery }
 *       400: { description: No images or the wrong file type }
 *       404: { description: ROOM_TYPE_NOT_FOUND }
 */
router.post(
  '/:id/images',
  authenticate,
  manage,
  uploadRoomTypeImages,
  asyncHandler(roomTypeController.addImages),
);

/**
 * @openapi
 * /room-types/{id}/images/order:
 *   patch:
 *     tags: [Room types]
 *     summary: Reorder the gallery
 *     description: Send every image id for this type once. The first becomes the cover.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [imageIds]
 *             properties:
 *               imageIds: { type: array, items: { type: integer } }
 *     responses:
 *       200: { description: Gallery reordered }
 *       400: { description: INVALID_ORDER }
 */
router.patch(
  '/:id/images/order',
  authenticate,
  manage,
  validate(reorderImagesSchema),
  asyncHandler(roomTypeController.reorderImages),
);

/**
 * @openapi
 * /room-types/{id}/images/{imageId}:
 *   delete:
 *     tags: [Room types]
 *     summary: Delete a gallery image
 *     description: Removes the asset from Cloudinary and promotes the next image if it was the cover.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *       - { in: path, name: imageId, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: Image removed }
 *       404: { description: NOT_FOUND }
 */
router.delete(
  '/:id/images/:imageId',
  authenticate,
  manage,
  asyncHandler(roomTypeController.removeImage),
);

export default router;
