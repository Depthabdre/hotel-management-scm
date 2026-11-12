import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validateQuery } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { reportController } from '../controllers/report.controller';
import {
  reportPdfQuerySchema,
  reportHourlySeriesQuerySchema,
  reportRangeQuerySchema,
  reportSeriesQuerySchema,
} from '../validators/report.validators';

const router = Router();
const analytics = authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.ACCOUNTANT);

/**
 * @openapi
 * /reports/summary:
 *   get:
 *     tags: [Reports]
 *     summary: KPI summary for a date range (occupancy, ADR, RevPAR, revenue) with period-over-period deltas
 *     description: >
 *       Powers the KPI cards and the report summary strip. `deltas` compares each metric with the
 *       preceding equal-length window and is a signed percentage, or null when there is no prior data.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: from, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: to, required: true, schema: { type: string, format: date } }
 *     responses:
 *       200: { description: Summary KPIs report strip and period-over-period deltas }
 *       400: { description: VALIDATION_ERROR }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 */
router.get(
  '/summary',
  authenticate,
  analytics,
  validateQuery(reportRangeQuerySchema),
  asyncHandler(reportController.summary),
);

/**
 * @openapi
 * /reports/occupancy:
 *   get:
 *     tags: [Reports]
 *     summary: Occupancy series for the occupancy chart
 *     description: Each point has date, occupied rooms, available rooms, and occupancyRate. Use by=week or by=month to bucket.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: from, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: to, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: by, schema: { type: string, enum: [day, week, month], default: day } }
 *     responses:
 *       200: { description: Array of occupancy points }
 *       400: { description: VALIDATION_ERROR }
 *       401: { description: Unauthorized }
 */
router.get(
  '/occupancy',
  authenticate,
  analytics,
  validateQuery(reportSeriesQuerySchema),
  asyncHandler(reportController.occupancy),
);

/**
 * @openapi
 * /reports/revenue:
 *   get:
 *     tags: [Reports]
 *     summary: Revenue series for the revenue chart
 *     description: Revenue per day (or per week or month via by), from non-void invoices by issue date.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: from, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: to, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: by, schema: { type: string, enum: [day, week, month], default: day } }
 *     responses:
 *       200: { description: Array of revenue points per date }
 *       400: { description: VALIDATION_ERROR }
 *       401: { description: Unauthorized }
 */
router.get(
  '/revenue',
  authenticate,
  analytics,
  validateQuery(reportSeriesQuerySchema),
  asyncHandler(reportController.revenue),
);

/**
 * @openapi
 * /reports/staff-performance:
 *   get:
 *     tags: [Reports]
 *     summary: Staff activity and housekeeping completion for a date range
 *     description: byStaff lists bookings created per user; housekeeping gives completed/total tasks and completionRate.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: from, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: to, required: true, schema: { type: string, format: date } }
 *     responses:
 *       200: { description: Staff bookings and housekeeping completion }
 *       400: { description: VALIDATION_ERROR }
 *       401: { description: Unauthorized }
 */
router.get(
  '/staff-performance',
  authenticate,
  analytics,
  validateQuery(reportRangeQuerySchema),
  asyncHandler(reportController.staffPerformance),
);

/**
 * @openapi
 * /reports/invoice-summary:
 *   get:
 *     tags: [Reports]
 *     summary: Invoice status breakdown for a date range (for the invoice summary donut)
 *     description: Counts, percentages, and summed amounts for paid / partially paid / unpaid invoices issued in the range.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: from, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: to, required: true, schema: { type: string, format: date } }
 *     responses:
 *       200: { description: Invoice counts percentages and amounts }
 *       400: { description: VALIDATION_ERROR }
 *       401: { description: Unauthorized }
 */
router.get(
  '/invoice-summary',
  authenticate,
  analytics,
  validateQuery(reportRangeQuerySchema),
  asyncHandler(reportController.invoiceSummary),
);

/**
 * @openapi
 * /reports/reservations-by-source:
 *   get:
 *     tags: [Reports]
 *     summary: Booking counts and shares per source for the progress bars
 *     description: >
 *       Counts reservations by when they were made rather than when the stay falls. Every
 *       source is listed even at zero so the rows stay put. Cancelled bookings are included
 *       because the source still describes where the booking came from.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: from, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: to, required: true, schema: { type: string, format: date } }
 *     responses:
 *       200: { description: Total bookings and a row per source }
 *       400: { description: VALIDATION_ERROR }
 *       401: { description: Unauthorized }
 */
router.get(
  '/reservations-by-source',
  authenticate,
  analytics,
  validateQuery(reportRangeQuerySchema),
  asyncHandler(reportController.reservationsBySource),
);

/**
 * @openapi
 * /reports/staff-status:
 *   get:
 *     tags: [Reports]
 *     summary: Headcount split between active and deactivated staff
 *     description: A snapshot of the whole staff list rather than a date range.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Totals and percentages }
 *       401: { description: Unauthorized }
 */
router.get('/staff-status', authenticate, analytics, asyncHandler(reportController.staffStatus));

/**
 * @openapi
 * /reports/room-status-distribution:
 *   get:
 *     tags: [Reports]
 *     summary: Rooms per status for the donut chart
 *     description: >
 *       A snapshot of active rooms. Deactivated rooms are left out since they are neither
 *       available nor occupied. Every status is listed even at zero.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Total rooms and a row per status }
 *       401: { description: Unauthorized }
 */
router.get(
  '/room-status-distribution',
  authenticate,
  analytics,
  asyncHandler(reportController.roomStatusDistribution),
);

/**
 * @openapi
 * /reports/revenue-by-service:
 *   get:
 *     tags: [Reports]
 *     summary: Folio charges split into five service lines
 *     description: >
 *       Pre-tax line items grouped by category so the totals sit below the invoice revenue in
 *       /reports/revenue which carries VAT and service charge. Buckets are zero filled.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: from, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: to, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: by, description: Hourly is capped at two days, schema: { type: string, enum: [day, week, month, hour], default: day } }
 *     responses:
 *       200: { description: Service definitions and one row per bucket }
 *       400: { description: VALIDATION_ERROR }
 *       401: { description: Unauthorized }
 */
router.get(
  '/revenue-by-service',
  authenticate,
  analytics,
  validateQuery(reportHourlySeriesQuerySchema),
  asyncHandler(reportController.revenueByService),
);

/**
 * @openapi
 * /reports/revpar-vs-adr:
 *   get:
 *     tags: [Reports]
 *     summary: ADR against RevPAR over time
 *     description: >
 *       ADR is revenue per room night sold and RevPAR is revenue per room available. An hourly
 *       bucket reports the day so far rather than that hour alone, so at 2 PM it is the average
 *       rate of the rooms occupied by 2 PM.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: from, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: to, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: by, description: Hourly is capped at two days, schema: { type: string, enum: [day, week, month, hour], default: day } }
 *     responses:
 *       200: { description: One row per bucket with adr and revPar }
 *       400: { description: VALIDATION_ERROR }
 *       401: { description: Unauthorized }
 */
router.get(
  '/revpar-vs-adr',
  authenticate,
  analytics,
  validateQuery(reportHourlySeriesQuerySchema),
  asyncHandler(reportController.revParVsAdr),
);

/**
 * @openapi
 * /reports/housekeeping-completion:
 *   get:
 *     tags: [Reports]
 *     summary: Housekeeping task completion for the radial gauge
 *     description: >
 *       The same figures the staff performance report carries under housekeeping. targetMet is
 *       a completion rate of 80 percent or better.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: from, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: to, required: true, schema: { type: string, format: date } }
 *     responses:
 *       200: { description: Completed total and rate }
 *       400: { description: VALIDATION_ERROR }
 *       401: { description: Unauthorized }
 */
router.get(
  '/housekeeping-completion',
  authenticate,
  analytics,
  validateQuery(reportRangeQuerySchema),
  asyncHandler(reportController.housekeepingCompletion),
);

/**
 * @openapi
 * /reports/guest-satisfaction:
 *   get:
 *     tags: [Reports]
 *     summary: Guest review scores by category
 *     description: >
 *       Nothing in the product collects reviews yet so every score is null and totalReviews is
 *       zero. The shape is fixed so the widget can show an empty state until reviews exist.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: from, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: to, required: true, schema: { type: string, format: date } }
 *     responses:
 *       200: { description: Overall score and a row per category }
 *       400: { description: VALIDATION_ERROR }
 *       401: { description: Unauthorized }
 */
router.get(
  '/guest-satisfaction',
  authenticate,
  analytics,
  validateQuery(reportRangeQuerySchema),
  asyncHandler(reportController.guestSatisfaction),
);

/**
 * @openapi
 * /reports/pdf:
 *   get:
 *     tags: [Reports]
 *     summary: Download the performance report for a date range as a PDF (Owner/Manager/Admin/Accountant)
 *     description: Choose sections to include; the trend section is a revenue bar chart bucketed by the by parameter.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: from, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: to, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: sections, description: Comma separated subset of kpis invoices staff trend (default kpis invoices staff), schema: { type: string } }
 *       - { in: query, name: by, description: Trend granularity, schema: { type: string, enum: [day, week, month], default: month } }
 *     responses:
 *       200: { description: A PDF attachment }
 *       400: { description: VALIDATION_ERROR }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 */
router.get(
  '/pdf',
  authenticate,
  analytics,
  validateQuery(reportPdfQuerySchema),
  asyncHandler(reportController.pdf),
);

export default router;
