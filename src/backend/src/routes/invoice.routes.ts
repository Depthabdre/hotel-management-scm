import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate, validateQuery } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { invoiceController } from '../controllers/invoice.controller';
import {
  generateInvoiceSchema,
  listInvoicesQuerySchema,
  recordPaymentSchema,
} from '../validators/invoice.validators';

const router = Router();
const billing = authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.ACCOUNTANT, Role.FRONT_DESK);

/**
 * @openapi
 * /invoices:
 *   post:
 *     tags: [Invoices]
 *     summary: Generate an invoice from a reservation's uninvoiced folio charges
 *     description: >
 *       Sums the reservation's not-yet-invoiced folio items, applies the service charge
 *       and VAT, and issues an invoice. Rejects a folio with no uninvoiced charges.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [reservationId]
 *             properties:
 *               reservationId: { type: integer, example: 42 }
 *     responses:
 *       201: { description: Invoice generated (with items, totals, amountPaid, balance) }
 *       400: { description: FOLIO_EMPTY or validation error }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 *       404: { description: RESERVATION_NOT_FOUND or FOLIO_NOT_FOUND }
 */
router.post(
  '/',
  authenticate,
  billing,
  validate(generateInvoiceSchema),
  asyncHandler(invoiceController.generate),
);

/**
 * @openapi
 * /invoices:
 *   get:
 *     tags: [Invoices]
 *     summary: List invoices (filter by reservation and status; paginated)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: reservationId, schema: { type: integer } }
 *       - { in: query, name: status, schema: { type: string, enum: [ISSUED, PARTIALLY_PAID, PAID, VOID] } }
 *       - { in: query, name: search, schema: { type: string }, description: Free-text search by invoice number or guest name }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: Paginated invoices }
 */
router.get(
  '/',
  authenticate,
  billing,
  validateQuery(listInvoicesQuerySchema),
  asyncHandler(invoiceController.list),
);

/**
 * @openapi
 * /invoices/{id}:
 *   get:
 *     tags: [Invoices]
 *     summary: Get a single invoice with items, payments, and balance
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Invoice }
 *       404: { description: INVOICE_NOT_FOUND }
 */
router.get('/:id', authenticate, billing, asyncHandler(invoiceController.getById));

/**
 * @openapi
 * /invoices/{id}/payments:
 *   post:
 *     tags: [Invoices]
 *     summary: Record a payment against an invoice and update its status
 *     description: >
 *       Logs a desk payment (cash, POS card, Telebirr, bank transfer). Recomputes the
 *       invoice status to PARTIALLY_PAID or PAID and rejects any amount over the balance.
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
 *             required: [reservationId]
 *             properties:
 *               reservationId: { type: integer, example: 42 }
 *               folioItemIds:
 *                 type: array
 *                 items: { type: integer }
 *                 description: Split billing. Invoice only these charges. Omit to invoice all uninvoiced charges.
 *                 example: [14, 15]
 *               billedTo:
 *                 type: string
 *                 description: Payer name. Defaults to the guest.
 *                 example: "Horan Technologies PLC"
 *     responses:
 *       201: { description: Invoice generated (with items, totals, amountPaid, balance) }
 *       400: { description: FOLIO_EMPTY, INVALID_FOLIO_ITEMS, or validation error }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 *       404: { description: INVOICE_NOT_FOUND }
 *       409: { description: INVOICE_VOID (invoice was voided) }
 */
router.post(
  '/:id/payments',
  authenticate,
  billing,
  validate(recordPaymentSchema),
  asyncHandler(invoiceController.recordPayment),
);

/**
 * @openapi
 * /invoices/{id}/void:
 *   patch:
 *     tags: [Invoices]
 *     summary: Void an unpaid invoice and release its charges
 *     description: >
 *       Cancels an invoice issued in error. The invoice is kept for the audit trail rather
 *       than deleted, and its folio charges are released so they can be re-invoiced.
 *       An invoice with recorded payments must be refunded instead.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Invoice voided; its charges are released }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 *       404: { description: INVOICE_NOT_FOUND }
 *       409: { description: INVOICE_VOID (already void) or INVOICE_HAS_PAYMENTS }
 */
router.patch(
  '/:id/void',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN, Role.ACCOUNTANT),
  asyncHandler(invoiceController.void),
);

/**
 * @openapi
 * /invoices/{id}/pdf:
 *   get:
 *     tags: [Invoices]
 *     summary: Download the invoice as a PDF
 *     description: >
 *       Renders the invoice server-side and streams it as a PDF attachment named
 *       after the invoice number. Returns binary, not the usual JSON envelope.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: The invoice PDF
 *         content:
 *           application/pdf:
 *             schema: { type: string, format: binary }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 *       404: { description: INVOICE_NOT_FOUND }
 */
router.get('/:id/pdf', authenticate, billing, asyncHandler(invoiceController.pdf));

export default router;
