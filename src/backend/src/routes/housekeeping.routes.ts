import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate, validateQuery } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { housekeepingController } from '../controllers/housekeeping.controller';
import {
  createHousekeepingTaskSchema,
  listHousekeepingTasksQuerySchema,
  updateTaskStatusSchema,
} from '../validators/housekeeping.validators';

const router = Router();

/**
 * @openapi
 * /housekeeping/tasks:
 *   post:
 *     tags: [Housekeeping]
 *     summary: Create a housekeeping or maintenance task
 *     description: >
 *       Manual task creation, mainly for logging maintenance issues. Creating a
 *       MAINTENANCE task also sets the room status to MAINTENANCE. Cleaning tasks are
 *       normally auto-created on check-out.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [roomId]
 *             properties:
 *               roomId: { type: integer, example: 4 }
 *               taskType: { type: string, enum: [CLEANING, MAINTENANCE], default: CLEANING }
 *               note: { type: string, example: "AC not cooling" }
 *     responses:
 *       201: { description: Task created }
 *       400: { description: Validation error }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 *       404: { description: ROOM_NOT_FOUND }
 */
router.post(
  '/tasks',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK, Role.HOUSE_KEEPING),
  validate(createHousekeepingTaskSchema),
  asyncHandler(housekeepingController.create),
);

/**
 * @openapi
 * /housekeeping/tasks:
 *   get:
 *     tags: [Housekeeping]
 *     summary: List housekeeping tasks (filter by status, type, room, assignee; paginated)
 *     description: >
 *       Powers the shared housekeeping board. All housekeeping and front desk roles
 *       see the same tasks.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: status, schema: { type: string, enum: [PENDING, DONE] } }
 *       - { in: query, name: taskType, schema: { type: string, enum: [CLEANING, MAINTENANCE] } }
 *       - { in: query, name: roomId, schema: { type: integer } }
 *       - { in: query, name: search, schema: { type: string }, description: Free-text search by room number or note }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: Paginated list of housekeeping tasks }
 *       400: { description: Validation error }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 */
router.get(
  '/tasks',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK, Role.HOUSE_KEEPING),
  validateQuery(listHousekeepingTasksQuerySchema),
  asyncHandler(housekeepingController.list),
);

/**
 * @openapi
 * /housekeeping/tasks/{id}:
 *   get:
 *     tags: [Housekeeping]
 *     summary: Get a single housekeeping task
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Housekeeping task with room and user relations }
 *       400: { description: Invalid id }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 *       404: { description: TASK_NOT_FOUND }
 */
router.get(
  '/tasks/:id',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK, Role.HOUSE_KEEPING),
  asyncHandler(housekeepingController.getById),
);

/**
 * @openapi
 * /housekeeping/tasks/{id}/status:
 *   patch:
 *     tags: [Housekeeping]
 *     summary: Update task status (PENDING / DONE)
 *     description: >
 *       Marking a task DONE stamps completedAt and returns the room to AVAILABLE.
 *       The only transition is PENDING to DONE; DONE is final.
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
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [PENDING, DONE] }
 *     responses:
 *       200: { description: Task status updated; room returns to AVAILABLE when DONE }
 *       400: { description: Validation error }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 *       404: { description: TASK_NOT_FOUND }
 *       409: { description: INVALID_STATUS_TRANSITION }
 */
router.patch(
  '/tasks/:id/status',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.HOUSE_KEEPING),
  validate(updateTaskStatusSchema),
  asyncHandler(housekeepingController.updateStatus),
);

/**
 * @openapi
 * /housekeeping/stats:
 *   get:
 *     tags: [Housekeeping]
 *     summary: Housekeeping task counts for the board summary
 *     description: Task counts across the shared board.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Task counts
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status: { type: string, example: success }
 *                 message: { type: string, example: Housekeeping stats retrieved }
 *                 data:
 *                   type: object
 *                   properties:
 *                     pending: { type: integer, example: 12 }
 *                     done: { type: integer, example: 40 }
 *                     cleaning: { type: integer, example: 48 }
 *                     maintenance: { type: integer, example: 7 }
 *                     total: { type: integer, example: 55 }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 */
router.get(
  '/stats',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK, Role.HOUSE_KEEPING),
  asyncHandler(housekeepingController.stats),
);

export default router;
