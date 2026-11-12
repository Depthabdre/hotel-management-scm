import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { asyncHandler } from '../utils/async-handler';
import { dashboardController } from '../controllers/dashboard.controller';

const router = Router();

/**
 * @openapi
 * /dashboard:
 *   get:
 *     tags: [Dashboard]
 *     summary: Role-scoped dashboard KPIs and summary widgets for the authenticated user
 *     description: Returns a payload shaped by the caller's role. Tables (arrivals, payments, activity) and charts use their own list/report endpoints.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Dashboard payload for the caller's role }
 *       401: { description: Unauthorized }
 */
router.get('/', authenticate, asyncHandler(dashboardController.get));

export default router;
