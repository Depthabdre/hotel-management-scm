import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { Role } from '@prisma/client';
import { asyncHandler } from '../utils/async-handler';
import { reservationController } from '../controllers/reservation.controller';
import {
  addFolioItemsSchema,
  CreateReservationSchema,
  extendReservationSchema,
  finalizeCheckoutSchema,
  listReservationsQuerySchema,
  prepaymentSchema,
  updateReservationSchema,
  updateReservationStatusSchema,
} from '../validators/reservation.validators';
import { validate, validateQuery } from '../middleware/validate';

const router = Router();

/**
 * @openapi
 * /reservations:
 *   post:
 *     tags: [Reservations]
 *     summary: Create a booking (Owner/Manager/Admin/Front Desk)
 *     description: >
 *       Creates a reservation. WALK_IN bookings are created CONFIRMED (the guest is at the desk);
 *       ONLINE/PHONE bookings start PENDING until a prepayment confirms them. Rejects overlapping
 *       active bookings for the same room, enforces capacity, and snapshots the total price.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [guestId, roomId, checkIn, checkOut]
 *             properties:
 *               guestId: { type: integer, example: 1 }
 *               roomId: { type: integer, example: 1 }
 *               checkIn: { type: string, format: date, example: "2026-07-10" }
 *               checkOut: { type: string, format: date, example: "2026-07-14" }
 *               adults: { type: integer, default: 1, example: 2 }
 *               children: { type: integer, default: 0, example: 0 }
 *               source: { type: string, enum: [WALK_IN, PHONE, ONLINE], default: WALK_IN }
 *               notes: { type: string, example: "Late check-in expected" }
 *     responses:
 *       201: { description: Reservation created }
 *       400: { description: Validation error (bad dates) or OVER_CAPACITY }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden (not a booking role) }
 *       404: { description: Room or guest not found }
 *       409: { description: DOUBLE_BOOKING (room already booked for the range) }
 */
router.post(
  '/',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK),
  validate(CreateReservationSchema),
  asyncHandler(reservationController.create),
);

/**
 * @openapi
 * /reservations:
 *   get:
 *     tags: [Reservations]
 *     summary: List reservations (filter by status, source, room, guest, date window; paginated)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: status, description: Repeatable or comma separated for multiple statuses, schema: { type: array, items: { type: string, enum: [PENDING, CONFIRMED, CHECKED_IN, CHECKED_OUT, CANCELLED, NO_SHOW] } }, style: form, explode: true }
 *       - { in: query, name: source, schema: { type: string, enum: [WALK_IN, PHONE, ONLINE] } }
 *       - { in: query, name: roomId, schema: { type: integer } }
 *       - { in: query, name: guestId, schema: { type: integer } }
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *       - { in: query, name: hasUnbilledItems, schema: { type: boolean }, description: When true, returns only reservations with folio items not yet invoiced, each with folioSummary.unbilledTotal and folioSummary.unbilledItems }
 *       - { in: query, name: search, schema: { type: string }, description: Free-text search by room number or guest name, phone, or email }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: Paginated list of reservations; items include folioSummary (unbilledTotal + unbilledItems) when hasUnbilledItems is set }
 */
router.get(
  '/',
  authenticate,
  validateQuery(listReservationsQuerySchema),
  asyncHandler(reservationController.list),
);

/**
 * @openapi
 * /reservations/stats:
 *   get:
 *     tags: [Reservations]
 *     summary: Reservation counts by status for the dashboard
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Counts (pending, confirmed, checkedIn, checkedOut, cancelled, noShow, total) }
 *       401: { description: Unauthorized }
 */
router.get('/stats', authenticate, asyncHandler(reservationController.stats));

/**
 * @openapi
 * /reservations/{id}:
 *   get:
 *     tags: [Reservations]
 *     summary: Get a single reservation
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Reservation }
 *       400: { description: Invalid id }
 *       404: { description: Reservation not found }
 */
router.get('/:id', authenticate, asyncHandler(reservationController.getById));

/**
 * @openapi
 * /reservations/{id}:
 *   patch:
 *     tags: [Reservations]
 *     summary: Modify a booking (dates, room, occupancy, notes) - PENDING/CONFIRMED only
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
 *               checkIn: { type: string, format: date }
 *               checkOut: { type: string, format: date }
 *               roomId: { type: integer }
 *               adults: { type: integer }
 *               children: { type: integer }
 *               notes: { type: string }
 *     responses:
 *       200: { description: Reservation updated }
 *       400: { description: Validation error or OVER_CAPACITY }
 *       403: { description: Forbidden }
 *       404: { description: Reservation or room not found }
 *       409: { description: DOUBLE_BOOKING or INVALID_STATUS_TRANSITION }
 */
router.patch(
  '/:id',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK),
  validate(updateReservationSchema),
  asyncHandler(reservationController.update),
);

/**
 * @openapi
 * /reservations/{id}/extend:
 *   patch:
 *     tags: [Reservations]
 *     summary: Extend a checked-in stay by moving the checkout date forward
 *     description: >
 *       CHECKED_IN only. The new checkout must be after the current one and the extra nights
 *       must be free for the room. The added nights are priced and posted as a ROOM folio charge.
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
 *             required: [checkOut]
 *             properties:
 *               checkOut: { type: string, format: date, example: "2026-07-16" }
 *     responses:
 *       200: { description: Stay extended; extra nights added as a folio charge }
 *       400: { description: VALIDATION_ERROR (new checkout not after current) }
 *       403: { description: Forbidden }
 *       404: { description: Reservation or folio not found }
 *       409: { description: INVALID_STATUS_TRANSITION (not CHECKED_IN) or DOUBLE_BOOKING }
 */
router.patch(
  '/:id/extend',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK),
  validate(extendReservationSchema),
  asyncHandler(reservationController.extend),
);

/**
 * @openapi
 * /reservations/{id}/status:
 *   patch:
 *     tags: [Reservations]
 *     summary: Change reservation status (confirm / cancel / no-show)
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
 *               status: { type: string, enum: [CONFIRMED, CANCELLED, NO_SHOW] }
 *               note: { type: string, example: "Guest cancelled by phone" }
 *     responses:
 *       200: { description: Status updated }
 *       400: { description: Validation error }
 *       403: { description: Forbidden }
 *       404: { description: Reservation not found }
 *       409: { description: INVALID_STATUS_TRANSITION }
 */
router.patch(
  '/:id/status',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK),
  validate(updateReservationStatusSchema),
  asyncHandler(reservationController.updateStatus),
);

/**
 * @openapi
 * /reservations/{id}/prepayment:
 *   post:
 *     tags: [Reservations]
 *     summary: Record a prepayment/deposit; confirms the booking if it is PENDING
 *     description: >
 *       Records a reservation-level payment. A PENDING reservation is moved to CONFIRMED.
 *       Walk-ins that pay at the desk do not need this. The deposit is credited at checkout.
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
 *             required: [amount, method]
 *             properties:
 *               amount: { type: number, example: 4000 }
 *               method: { type: string, enum: [CASH, CARD_POS, TELEBIRR, BANK_TRANSFER, CHAPA] }
 *               reference: { type: string }
 *     responses:
 *       200: { description: Prepayment recorded; reservation confirmed when it was pending }
 *       400: { description: Validation error }
 *       403: { description: Forbidden }
 *       404: { description: Reservation not found }
 *       409: { description: INVALID_STATUS_TRANSITION (not PENDING or CONFIRMED) }
 */
router.post(
  '/:id/prepayment',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK),
  validate(prepaymentSchema),
  asyncHandler(reservationController.prepayment),
);

/**
 * @openapi
 * /reservations/{id}/check-in:
 *   post:
 *     tags: [Reservations]
 *     summary: Check a guest in (CONFIRMED → CHECKED_IN); opens the folio, occupies the room
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Checked in; reservation with embedded open folio }
 *       400: { description: ID_REQUIRED (guest ID not captured) }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden (not a booking role) }
 *       404: { description: Reservation not found }
 *       409: { description: INVALID_STATUS_TRANSITION (not CONFIRMED) }
 */
router.post(
  '/:id/check-in',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK),
  asyncHandler(reservationController.checkIn),
);

/**
 * @openapi
 * /reservations/{id}/reinstate:
 *   post:
 *     tags: [Reservations]
 *     summary: Reinstate a no-show (NO_SHOW → CONFIRMED); re-checks the dates are still free
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Reinstated reservation }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden (not a booking role) }
 *       404: { description: Reservation not found }
 *       409: { description: INVALID_STATUS_TRANSITION (not a no-show) or DOUBLE_BOOKING (dates rebooked) }
 */
router.post(
  '/:id/reinstate',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK),
  asyncHandler(reservationController.reinstate),
);

/**
 * @openapi
 * /reservations/{id}/check-out:
 *   post:
 *     tags: [Reservations]
 *     summary: Check a guest out (CHECKED_IN -> CHECKED_OUT); closes folio, room to CLEANING, creates cleaning task
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Checked out; reservation with closed folio and the auto-created cleaning task }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden (not a booking role) }
 *       404: { description: Reservation not found }
 *       409: { description: INVALID_STATUS_TRANSITION (not CHECKED_IN) }
 */
router.post(
  '/:id/check-out',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK),
  asyncHandler(reservationController.checkOut),
);

/**
 * @openapi
 * /reservations/{id}/checkout-summary:
 *   get:
 *     tags: [Reservations]
 *     summary: Server-computed money summary for the checkout modal
 *     description: >
 *       Returns subtotal, service charge, VAT (on uninvoiced items), total charges, total paid,
 *       and remaining balance as decimal strings. The frontend never computes balances.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Checkout money summary }
 *       401: { description: Unauthorized }
 *       404: { description: FOLIO_NOT_FOUND }
 */
router.get(
  '/:id/checkout-summary',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK, Role.ACCOUNTANT),
  asyncHandler(reservationController.checkoutSummary),
);

/**
 * @openapi
 * /reservations/{id}/finalize-checkout:
 *   post:
 *     tags: [Reservations]
 *     summary: Atomic checkout - invoice uninvoiced items, take payment, check out if settled
 *     description: >
 *       One transaction. Generates an invoice for any uninvoiced folio items, distributes the
 *       payment across open invoices oldest-first, and checks the guest out only when the balance
 *       reaches zero (partial payment keeps them CHECKED_IN). Payment is optional for an already
 *       settled or comped stay. To split a bill, call POST /invoices first, then finalize the rest.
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
 *               payment:
 *                 type: object
 *                 required: [amount, method]
 *                 properties:
 *                   amount: { type: number, example: 3680.50 }
 *                   method: { type: string, enum: [CASH, CARD_POS, TELEBIRR, BANK_TRANSFER, CHAPA] }
 *                   reference: { type: string }
 *     responses:
 *       200: { description: Checkout completed or partial payment recorded }
 *       400: { description: OVERPAYMENT }
 *       401: { description: Unauthorized }
 *       404: { description: FOLIO_NOT_FOUND }
 *       409: { description: INVALID_STATUS_TRANSITION (not CHECKED_IN) }
 */
router.post(
  '/:id/finalize-checkout',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK, Role.ACCOUNTANT),
  validate(finalizeCheckoutSchema),
  asyncHandler(reservationController.finalizeCheckout),
);

/**
 * @openapi
 * /reservations/{id}/folio/items:
 *   post:
 *     tags: [Reservations]
 *     summary: Add one or more charges to an open folio (checked-in guest)
 *     description: >
 *       Each item needs either an explicit amount, or a quantity and unitPrice (amount is
 *       then quantity times unitPrice). category is any FolioCategory except ROOM.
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
 *             required: [items]
 *             properties:
 *               items:
 *                 type: array
 *                 minItems: 1
 *                 items:
 *                   type: object
 *                   required: [description]
 *                   properties:
 *                     description: { type: string, example: "Mini bar" }
 *                     category: { type: string, example: MINIBAR }
 *                     quantity: { type: integer, example: 2 }
 *                     unitPrice: { type: number, example: 225 }
 *                     amount: { type: number, example: 450 }
 *     responses:
 *       201: { description: Items added; returns the updated folio }
 *       400: { description: VALIDATION_ERROR (missing amount and quantity/unitPrice) }
 *       404: { description: Reservation or folio not found }
 *       409: { description: INVALID_STATUS_TRANSITION (not checked in, or folio closed) }
 */
router.post(
  '/:id/folio/items',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK),
  validate(addFolioItemsSchema),
  asyncHandler(reservationController.addFolioItems),
);

/**
 * @openapi
 * /reservations/{id}/folio:
 *   get:
 *     tags: [Reservations]
 *     summary: Get the folio (line items + running total) for a reservation
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: The folio with items }
 *       404: { description: Reservation or folio not found }
 */
router.get(
  '/:id/folio',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK, Role.ACCOUNTANT),
  asyncHandler(reservationController.getFolio),
);

export default router;
