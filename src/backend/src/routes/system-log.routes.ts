import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validateQuery } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { systemLogController } from '../controllers/system-log.controller';
import {
  listSystemLogsQuerySchema,
  systemLogSummaryQuerySchema,
} from '../validators/system-log.validators';

const router = Router();
const manage = authorize(Role.OWNER, Role.MANAGER, Role.ADMIN);

/**
 * @openapi
 * /system-logs/summary:
 *   get:
 *     tags: [System Logs]
 *     summary: HTTP error breakdown by status class (for the System Logs donut)
 *     description: Counts and percentages of logged 4xx and 5xx responses. Optional from and to narrow the window.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *     responses:
 *       200: { description: Totals with unauthorized forbidden badRequest notFound and serverError counts }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 */
router.get(
  '/summary',
  authenticate,
  manage,
  validateQuery(systemLogSummaryQuerySchema),
  asyncHandler(systemLogController.summary),
);

/**
 * @openapi
 * /system-logs:
 *   get:
 *     tags: [System Logs]
 *     summary: Recent HTTP errors for the System Alert table
 *     description: Paginated error rows with method path status code actor ip and user agent. Filter by statusCode.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: statusCode, schema: { type: integer } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: Paginated list of error log rows }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 */
router.get(
  '/',
  authenticate,
  manage,
  validateQuery(listSystemLogsQuerySchema),
  asyncHandler(systemLogController.list),
);

export default router;
