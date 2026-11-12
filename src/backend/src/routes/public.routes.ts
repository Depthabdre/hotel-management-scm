import { Router } from 'express';
import { validate, validateQuery } from '../middleware/validate';
import { publicBookingLimiter } from '../middleware/rate-limit';
import { asyncHandler } from '../utils/async-handler';
import { bookingController } from '../controllers/booking.controller';
import {
  createBookingSchema,
  publicAvailabilityQuerySchema,
} from '../validators/booking.validators';

const router = Router();

/**
 * @openapi
 * /public/availability:
 *   get:
 *     tags: [Public booking]
 *     summary: Rooms a guest can book for a stay, with the price for those nights
 *     description: >
 *       Unauthenticated. Powers the Telegram Mini App and any public booking page. Only rooms
 *       large enough for the party and free across the whole stay are returned.
 *     parameters:
 *       - { in: query, name: from, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: to, required: true, schema: { type: string, format: date } }
 *       - { in: query, name: adults, schema: { type: integer, default: 1 } }
 *       - { in: query, name: children, schema: { type: integer, default: 0 } }
 *       - { in: query, name: type, schema: { type: string, enum: [SINGLE, DOUBLE, TWIN, SUITE, DELUXE, FAMILY] } }
 *     responses:
 *       200: { description: Available rooms priced for the stay }
 *       400: { description: Validation error }
 *       429: { description: RATE_LIMITED }
 */
router.get(
  '/availability',
  publicBookingLimiter,
  validateQuery(publicAvailabilityQuerySchema),
  asyncHandler(bookingController.availability),
);

/**
 * @openapi
 * /public/bookings:
 *   post:
 *     tags: [Public booking]
 *     summary: Create a pending online booking and return a payment link
 *     description: >
 *       Unauthenticated. The price is computed on the server and never taken from the client.
 *       The booking stays PENDING until Chapa confirms the payment. Passing Telegram initData
 *       links the booking to that Telegram account once the signature is verified.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [from, to, roomId, fullName, phone]
 *             properties:
 *               from: { type: string, format: date }
 *               to: { type: string, format: date }
 *               roomId: { type: integer }
 *               adults: { type: integer, default: 1 }
 *               children: { type: integer, default: 0 }
 *               fullName: { type: string }
 *               phone: { type: string }
 *               email: { type: string, format: email }
 *               notes: { type: string }
 *               initData: { type: string, description: Telegram Mini App init data }
 *     responses:
 *       201: { description: Booking created with a checkout URL }
 *       400: { description: Validation error or OVER_CAPACITY }
 *       404: { description: ROOM_NOT_FOUND }
 *       409: { description: DOUBLE_BOOKING }
 *       429: { description: RATE_LIMITED }
 */
router.post(
  '/bookings',
  publicBookingLimiter,
  validate(createBookingSchema),
  asyncHandler(bookingController.create),
);

/**
 * @openapi
 * /public/bookings/{reference}:
 *   get:
 *     tags: [Public booking]
 *     summary: Status of an online booking by its payment reference
 *     parameters:
 *       - { in: path, name: reference, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Booking status }
 *       400: { description: INVALID_REFERENCE }
 *       404: { description: RESERVATION_NOT_FOUND }
 */
router.get('/bookings/:reference', publicBookingLimiter, asyncHandler(bookingController.status));

/**
 * @openapi
 * /public/bookings/{reference}/confirm:
 *   post:
 *     tags: [Public booking]
 *     summary: Re-check a payment with Chapa and confirm the booking if it succeeded
 *     description: >
 *       Called by the return page so the guest sees a result even when the webhook is delayed.
 *       The payment is verified with Chapa directly, so this cannot be used to fake a payment.
 *     parameters:
 *       - { in: path, name: reference, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Booking status after re-checking }
 *       400: { description: INVALID_REFERENCE }
 *       404: { description: RESERVATION_NOT_FOUND }
 */
router.post(
  '/bookings/:reference/confirm',
  publicBookingLimiter,
  asyncHandler(bookingController.confirm),
);

/**
 * @openapi
 * /public/payments/chapa/webhook:
 *   post:
 *     tags: [Public booking]
 *     summary: Chapa payment webhook
 *     description: >
 *       Verified against CHAPA_WEBHOOK_SECRET before anything is trusted. Always answers 200 so
 *       Chapa stops retrying, and failures are logged for us to chase.
 *     responses:
 *       200: { description: Acknowledged }
 *       401: { description: INVALID_SIGNATURE }
 */
router.post('/payments/chapa/webhook', asyncHandler(bookingController.webhook));

/**
 * @openapi
 * /public/telegram/guest-webhook:
 *   post:
 *     tags: [Public booking]
 *     summary: Telegram update sink for the guest bot
 *     description: >
 *       Registered automatically when PUBLIC_BASE_URL is an https address. Authenticated by the
 *       secret token Telegram echoes back in a header. Used for pre-checkout queries and
 *       successful payments.
 *     responses:
 *       200: { description: Update accepted }
 *       401: { description: Wrong or missing secret token }
 */
router.post('/telegram/guest-webhook', asyncHandler(bookingController.guestWebhook));

export default router;
