import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validateQuery } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { auditController } from '../controllers/audit.controller';
import { listAuditQuerySchema } from '../validators/audit.validators';

const router = Router();

/**
 * @openapi
 * /audit:
 *   get:
 *     tags: [Audit]
 *     summary: Search the audit log (Owner/Manager/Admin), paginated
 *     description: >
 *       Every important mutation is recorded here. Each entry has a human summary, the
 *       acting user, the affected entity, and before/after for changed fields.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: userId, schema: { type: integer }, description: Filter by the acting user }
 *       - { in: query, name: entity, schema: { type: string }, description: "e.g. Reservation, Room, Invoice, User" }
 *       - { in: query, name: entityId, schema: { type: integer }, description: With entity, the full history of one record }
 *       - { in: query, name: action, schema: { type: string }, description: "e.g. CREATE, UPDATE, STATUS_CHANGE, DELETE" }
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: Paginated audit entries, newest first }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden (not a management role) }
 */
router.get(
  '/',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN),
  validateQuery(listAuditQuerySchema),
  asyncHandler(auditController.list),
);

/**
 * @openapi
 * /audit/pdf:
 *   get:
 *     tags: [Audit]
 *     summary: Download the filtered audit log as a PDF (Owner/Manager/Admin)
 *     description: Same filters as the list. Exports the most recent matching entries (capped) as a paginated table.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: userId, schema: { type: integer } }
 *       - { in: query, name: entity, schema: { type: string } }
 *       - { in: query, name: entityId, schema: { type: integer } }
 *       - { in: query, name: action, schema: { type: string } }
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *     responses:
 *       200: { description: A PDF attachment }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden (not a management role) }
 */
router.get(
  '/pdf',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN),
  validateQuery(listAuditQuerySchema),
  asyncHandler(auditController.pdf),
);

export default router;
