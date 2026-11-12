import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate, validateQuery } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { seasonalPriceController } from '../controllers/seasonal-price.controller';
import {
  createSeasonalPriceSchema,
  listSeasonalPricesQuerySchema,
  updateSeasonalPriceSchema,
} from '../validators/seasonal-price.validators';

const router = Router();
const manage = authorize(Role.OWNER, Role.ADMIN, Role.MANAGER);

/**
 * @openapi
 * /settings/seasonal-prices:
 *   post:
 *     tags: [Seasonal Prices]
 *     summary: Create a type-scoped seasonal price (Owner/Admin/Manager)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [type, name, startDate, endDate, rate]
 *             properties:
 *               type: { type: string, enum: [SINGLE, DOUBLE, TWIN, SUITE, DELUXE, FAMILY] }
 *               name: { type: string, example: "Christmas Peak" }
 *               startDate: { type: string, format: date, example: "2026-12-20" }
 *               endDate: { type: string, format: date, example: "2027-01-05" }
 *               rate: { type: number, example: 6000 }
 *     responses:
 *       201: { description: Seasonal price created }
 *       400: { description: Validation error }
 *       403: { description: Forbidden (not manage role) }
 *       409: { description: Overlapping seasonal price for the same type }
 */
router.post(
  '/',
  authenticate,
  manage,
  validate(createSeasonalPriceSchema),
  asyncHandler(seasonalPriceController.create),
);

/**
 * @openapi
 * /settings/seasonal-prices:
 *   get:
 *     tags: [Seasonal Prices]
 *     summary: List seasonal prices (filter by type / activeOnly, paginated)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [SINGLE, DOUBLE, TWIN, SUITE, DELUXE, FAMILY] }
 *       - in: query
 *         name: activeOnly
 *         schema: { type: boolean }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *         description: Free-text search by name
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200: { description: Paginated list of seasonal prices }
 */
router.get(
  '/',
  authenticate,
  validateQuery(listSeasonalPricesQuerySchema),
  asyncHandler(seasonalPriceController.list),
);

/**
 * @openapi
 * /settings/seasonal-prices/{id}:
 *   get:
 *     tags: [Seasonal Prices]
 *     summary: Get one seasonal price
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200: { description: Seasonal price }
 *       400: { description: Invalid id }
 *       404: { description: Seasonal price not found }
 */
router.get('/:id', authenticate, asyncHandler(seasonalPriceController.getById));

/**
 * @openapi
 * /settings/seasonal-prices/{id}:
 *   patch:
 *     tags: [Seasonal Prices]
 *     summary: Update a seasonal price (Owner/Admin/Manager)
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
 *               type: { type: string, enum: [SINGLE, DOUBLE, TWIN, SUITE, DELUXE, FAMILY] }
 *               name: { type: string }
 *               startDate: { type: string, format: date }
 *               endDate: { type: string, format: date }
 *               rate: { type: number }
 *     responses:
 *       200: { description: Seasonal price updated }
 *       400: { description: Validation error or invalid id }
 *       403: { description: Forbidden (not manage role) }
 *       404: { description: Seasonal price not found }
 *       409: { description: Overlapping seasonal price for the same type }
 */
router.patch(
  '/:id',
  authenticate,
  manage,
  validate(updateSeasonalPriceSchema),
  asyncHandler(seasonalPriceController.update),
);

/**
 * @openapi
 * /settings/seasonal-prices/{id}:
 *   delete:
 *     tags: [Seasonal Prices]
 *     summary: Soft-delete a seasonal price (Owner/Admin/Manager)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200: { description: Seasonal price removed }
 *       400: { description: Invalid id }
 *       403: { description: Forbidden (not manage role) }
 *       404: { description: Seasonal price not found }
 */
router.delete('/:id', authenticate, manage, asyncHandler(seasonalPriceController.remove));

export default router;
