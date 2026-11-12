import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate, validateQuery } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { guestController } from '../controllers/guest.controller';
import {
  captureIdSchema,
  createGuestSchema,
  listGuestsQuerySchema,
  updateGuestSchema,
} from '../validators/guest.validators';
import { uploadIdPhoto } from '../middleware/upload';

const router = Router();
const booking = authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK);

/**
 * @openapi
 * /guests:
 *   post:
 *     tags: [Guests]
 *     summary: Create a guest profile (Owner/Manager/Admin/Front Desk)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fullName, phone]
 *             properties:
 *               fullName: { type: string }
 *               phone: { type: string }
 *               email: { type: string }
 *               nationality: { type: string }
 *               idType: { type: string, enum: [FAYDA, PASSPORT] }
 *               idCode: { type: string }
 *     responses:
 *       201: { description: Guest created }
 *       400: { description: Validation error }
 *       403: { description: Forbidden }
 *       409: { description: Duplicate ID document }
 */
router.post(
  '/',
  authenticate,
  booking,
  validate(createGuestSchema),
  asyncHandler(guestController.create),
);

/**
 * @openapi
 * /guests:
 *   get:
 *     tags: [Guests]
 *     summary: List and search guests (paginated)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: search, schema: { type: string } }
 *       - in: query
 *         name: excludeReserved
 *         schema: { type: boolean, default: false }
 *         description: >
 *           Hides guests who already hold a stay so the new-booking picker cannot double-book
 *           one person. Pass from and to to hide only guests booked across those nights.
 *       - { in: query, name: from, schema: { type: string, format: date }, description: Stay start, requires to }
 *       - { in: query, name: to, schema: { type: string, format: date }, description: Stay end, requires from }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: Paginated list of guests }
 */
router.get(
  '/',
  authenticate,
  validateQuery(listGuestsQuerySchema),
  asyncHandler(guestController.list),
);

/**
 * @openapi
 * /guests/{id}:
 *   get:
 *     tags: [Guests]
 *     summary: Get guest profile
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Guest profile retrieved }
 *       400: { description: Invalid id }
 *       404: { description: Guest not found }
 */
router.get('/:id', authenticate, asyncHandler(guestController.getById));

/**
 * @openapi
 * /guests/{id}:
 *   patch:
 *     tags: [Guests]
 *     summary: Update a guest profile (Owner/Manager/Admin/Front Desk)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               fullName: { type: string }
 *               phone: { type: string }
 *               email: { type: string }
 *               nationality: { type: string }
 *               idType: { type: string, enum: [FAYDA, PASSPORT] }
 *               idCode: { type: string }
 *     responses:
 *       200: { description: Guest updated }
 *       400: { description: Validation error or invalid id }
 *       403: { description: Forbidden }
 *       404: { description: Guest not found }
 *       409: { description: Duplicate ID document }
 */
router.patch(
  '/:id',
  authenticate,
  booking,
  validate(updateGuestSchema),
  asyncHandler(guestController.update),
);

/**
 * @openapi
 * /guests/{id}/id-photo:
 *   post:
 *     tags: [Guests]
 *     summary: Capture a guest ID document (multipart); uploads to Cloudinary and stores the URL
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file, idType, idCode]
 *             properties:
 *               file: { type: string, format: binary }
 *               idType: { type: string, enum: [FAYDA, PASSPORT] }
 *               idCode: { type: string }
 *     responses:
 *       200: { description: Guest ID captured (returns id, idType, idCode, idUrl) }
 *       400: { description: No file, bad type, too large, or validation error }
 *       403: { description: Forbidden }
 *       404: { description: Guest not found }
 *       409: { description: Duplicate ID document }
 */
router.post(
  '/:id/id-photo',
  authenticate,
  booking,
  uploadIdPhoto,
  validate(captureIdSchema),
  asyncHandler(guestController.captureId),
);

export default router;
