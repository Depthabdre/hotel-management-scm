import { Router } from 'express';
import { Role } from '@prisma/client';
import { validate, validateQuery } from '../middleware/validate';
import { authorize } from '../middleware/authorize';
import { asyncHandler } from '../utils/async-handler';
import { authenticate } from '../middleware/authenticate';
import { userController } from '../controllers/user.controller';
import {
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
} from '../validators/user.validators';

const router = Router();

/**
 * @openapi
 * /users:
 *   post:
 *     tags: [Users]
 *     summary: Create a staff account (Owner/Admin/Manager) - emails an activation link
 *     description: >
 *       Caller may only assign roles below their own. ACtivation email is sent and the new user
 *       activates by setting their password via the emailed link.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, firstName, lastName, role]
 *             properties:
 *               firstName: { type: string }
 *               middleName: { type: string }
 *               lastName: { type: string }
 *               email: { type: string, format: email }
 *               role: { type: string, enum: [ADMIN, MANAGER, FRONT_DESK, HOUSE_KEEPING, ACCOUNTANT] }
 *               telegramUsername:
 *                 type: string
 *                 example: sara_t
 *                 description: >
 *                   Optional. Used to mention the staff member in the Telegram alerts group.
 *                   A leading at sign is stripped before storage so both forms are accepted.
 *                   Staff can set this themselves later via the update endpoint.
 *     responses:
 *       201: { description: User created; activation email sent }
 *       403: { description: FORBIDDEN - caller may not assign that role }
 *       409: { description: USER_EXISTS or TELEGRAM_USERNAME_TAKEN }
 */
router.post(
  '/',
  authenticate,
  authorize(Role.ADMIN, Role.OWNER, Role.MANAGER),
  validate(createUserSchema),
  asyncHandler(userController.create),
);

/**
 * @openapi
 * /users:
 *   get:
 *     tags: [Users]
 *     summary: List/search users below your role (Owner/Admin/Manager), paginated
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: search, schema: { type: string }, description: name or email }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *       - { in: query, name: role, schema: { type: string, enum: [ADMIN, MANAGER, FRONT_DESK, HOUSE_KEEPING, ACCOUNTANT] } }
 *       - in: query
 *         name: active
 *         schema: { type: boolean }
 *         description: >
 *           Filters to exactly one state. Pass false for deactivated accounts only. This
 *           overrides includeInactive and is applied in the query so totals stay accurate.
 *       - { in: query, name: includeInactive, schema: { type: boolean, default: false }, description: Include deactivated accounts alongside active ones }
 *     responses:
 *       200: { description: Paginated list of users (roles below the caller only) }
 *       403: { description: Forbidden (not a management role) }
 */
router.get(
  '/',
  authenticate,
  authorize(Role.ADMIN, Role.OWNER, Role.MANAGER),
  validateQuery(listUsersQuerySchema),
  asyncHandler(userController.list),
);

/***
 * @openapi
 * /users/{id}:
 *   patch:
 *     tags: [Users]
 *     summary: Update a user account (Owner/Admin/Manager or yourself)
 *     description: >
 *       Management roles may update accounts below their own. Any user may update their own
 *       record, which is how staff set their own Telegram username. You cannot change your own
 *       role or your own active status.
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
 *               firstName: { type: string }
 *               middleName: { type: string }
 *               lastName: { type: string }
 *               email: { type: string, format: email }
 *               role: { type: string, enum: [ADMIN, MANAGER, FRONT_DESK, HOUSE_KEEPING, ACCOUNTANT] }
 *               active: { type: boolean, description: false deactivates, true reactivates (re-issues an activation link) }
 *               telegramUsername:
 *                 type: string
 *                 nullable: true
 *                 example: sara_t
 *                 description: >
 *                   Used to mention the staff member in the Telegram alerts group. A leading at
 *                   sign is stripped before storage. Send null or an empty string to clear it.
 *     responses:
 *       200: { description: User updated successfully }
 *       403: { description: FORBIDDEN - caller may not update that role }
 *       404: { description: USER_NOT_FOUND }
 *       409: { description: USER_EXISTS or TELEGRAM_USERNAME_TAKEN }
 */
router.patch('/:id', authenticate, validate(updateUserSchema), asyncHandler(userController.update));

export default router;
