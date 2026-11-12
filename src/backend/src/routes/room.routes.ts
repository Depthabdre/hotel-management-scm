import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate, validateQuery } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { roomController } from '../controllers/room.controller';
import {
  availabilityQuerySchema,
  createRoomSchema,
  ListRoomsQuerySchema,
  priceQuerySchema,
  updateRoomSchema,
} from '../validators/room.validators';

const router = Router();
const manage = authorize(Role.OWNER, Role.ADMIN, Role.MANAGER);

/**
 * @openapi
 * /rooms:
 *   post:
 *     tags: [Rooms]
 *     summary: Create a room (Owner/Admin/Manager)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [number, floor, type, baseRate, maxOccupancy]
 *             properties:
 *               number: { type: string, example: "301" }
 *               floor: { type: integer, example: 3 }
 *               type: { type: string, enum: [SINGLE, DOUBLE, TWIN, SUITE, DELUXE, FAMILY] }
 *               baseRate: { type: number, example: 4000 }
 *               maxOccupancy: { type: integer, example: 2 }
 *               amenities: { type: array, items: { type: string }, example: ["wifi", "ac"] }
 *               description: { type: string, example: "Corner room" }
 *     responses:
 *       201: { description: Room created }
 *       400: { description: Validation error }
 *       403: { description: Forbidden (not manage role) }
 *       409: { description: Room number already exists }
 */
router.post(
  '/',
  authenticate,
  manage,
  validate(createRoomSchema),
  asyncHandler(roomController.create),
);

/**
 * @openapi
 * /rooms:
 *   get:
 *     tags: [Rooms]
 *     summary: List rooms with filters and pagination
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: status, schema: { type: string, enum: [AVAILABLE, OCCUPIED, CLEANING, MAINTENANCE, OUT_OF_ORDER] } }
 *       - { in: query, name: type, schema: { type: string, enum: [SINGLE, DOUBLE, TWIN, SUITE, DELUXE, FAMILY] } }
 *       - { in: query, name: floor, schema: { type: integer } }
 *       - { in: query, name: search, schema: { type: string }, description: Case-insensitive match on room number or description }
 *       - { in: query, name: includeInactive, schema: { type: boolean } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: Paginated list of rooms }
 */
router.get(
  '/',
  authenticate,
  validateQuery(ListRoomsQuerySchema),
  asyncHandler(roomController.list),
);

/**
 * @openapi
 * /rooms/{id}:
 *   patch:
 *     tags: [Rooms]
 *     summary: Update a room (Owner/Admin/Manager)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               number: { type: string }
 *               floor: { type: integer }
 *               type: { type: string, enum: [SINGLE, DOUBLE, TWIN, SUITE, DELUXE, FAMILY] }
 *               baseRate: { type: number }
 *               maxOccupancy: { type: integer }
 *               amenities: { type: array, items: { type: string } }
 *               description: { type: string }
 *               status: { type: string, enum: [AVAILABLE, OCCUPIED, CLEANING, MAINTENANCE, OUT_OF_ORDER] }
 *     responses:
 *       200: { description: Room updated }
 *       400: { description: Validation error or invalid id }
 *       403: { description: Forbidden (not manage role) }
 *       404: { description: Room not found }
 *       409: { description: Room number already exists }
 */
router.patch(
  '/:id',
  authenticate,
  manage,
  validate(updateRoomSchema),
  asyncHandler(roomController.update),
);

/**
 * @openapi
 * /rooms/{id}:
 *   delete:
 *     tags: [Rooms]
 *     summary: Deactivate a room (soft delete, Owner/Admin/Manager)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200: { description: Room deactivated (active=false) }
 *       400: { description: Invalid id }
 *       403: { description: Forbidden (not manage role) }
 *       404: { description: Room not found }
 */
router.delete('/:id', authenticate, manage, asyncHandler(roomController.deactivate));

/**
 * @openapi
 * /rooms/availability:
 *   get:
 *     tags: [Rooms]
 *     summary: List rooms available now or for a given date range (half-open [from, to) - checkout night not charged); filter by type and paginate for infinite scroll
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [SINGLE, DOUBLE, TWIN, SUITE, DELUXE, FAMILY] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200: { description: Paginated available rooms; data is the page and meta has page limit total }
 *       400: { description: Invalid date range }
 */
router.get(
  '/availability',
  authenticate,
  validateQuery(availabilityQuerySchema),
  asyncHandler(roomController.availability),
);

/**
 * @openapi
 * /rooms/{id}/price:
 *   get:
 *     tags: [Rooms]
 *     summary: Price preview for a stay (half-open [from, to) - checkout night not charged)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: from
 *         required: true
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         required: true
 *         schema: { type: string, format: date }
 *     responses:
 *       200: { description: Per-night price breakdown }
 *       400: { description: Invalid date range or id }
 *       404: { description: Room not found }
 */
router.get(
  '/:id/price',
  authenticate,
  validateQuery(priceQuerySchema),
  asyncHandler(roomController.price),
);

/**
 * @openapi
 * /rooms/stats:
 *   get:
 *     tags: [Rooms]
 *     summary: Room counts by status for the dashboard
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Counts (available, occupied, cleaning, maintenance, outOfOrder, total) }
 *       401: { description: Unauthorized }
 */
router.get('/stats', authenticate, asyncHandler(roomController.stats));

/**
 * @openapi
 * /rooms/{id}:
 *   get:
 *     tags: [Rooms]
 *     summary: Get a single room by id
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200: { description: Room }
 *       400: { description: Invalid id }
 *       404: { description: Room not found }
 */
router.get('/:id', authenticate, asyncHandler(roomController.getById));

export default router;
