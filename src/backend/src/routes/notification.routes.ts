import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { validateQuery } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { notificationController } from '../controllers/notification.controller';
import { listNotificationsQuerySchema } from '../validators/notification.validators';

const router = Router();

/**
 * @openapi
 * /notifications:
 *   get:
 *     tags: [Notifications]
 *     summary: List the current user notifications (paginated)
 *     description: >
 *       Returns notifications belonging to the authenticated user only. Powers both the
 *       topbar dropdown and the notifications page. The meta block carries the unread total.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: unreadOnly, schema: { type: boolean, default: false } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20 } }
 *     responses:
 *       200: { description: Paginated list of notifications }
 *       400: { description: Validation error }
 *       401: { description: Unauthorized }
 */
router.get(
  '/',
  authenticate,
  validateQuery(listNotificationsQuerySchema),
  asyncHandler(notificationController.list),
);

/**
 * @openapi
 * /notifications/unread-count:
 *   get:
 *     tags: [Notifications]
 *     summary: Unread notification count for the topbar badge
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Unread count }
 *       401: { description: Unauthorized }
 */
router.get('/unread-count', authenticate, asyncHandler(notificationController.unreadCount));

/**
 * @openapi
 * /notifications/read-all:
 *   patch:
 *     tags: [Notifications]
 *     summary: Mark every unread notification as read
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: All notifications marked read }
 *       401: { description: Unauthorized }
 */
router.patch('/read-all', authenticate, asyncHandler(notificationController.markAllRead));

/**
 * @openapi
 * /notifications/{id}/read:
 *   patch:
 *     tags: [Notifications]
 *     summary: Mark a single notification as read
 *     description: >
 *       Scoped to the authenticated user. Marking a notification that belongs to someone
 *       else returns NOTIFICATION_NOT_FOUND.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Notification marked read }
 *       400: { description: Invalid id }
 *       401: { description: Unauthorized }
 *       404: { description: NOTIFICATION_NOT_FOUND }
 */
router.patch('/:id/read', authenticate, asyncHandler(notificationController.markRead));

export default router;
