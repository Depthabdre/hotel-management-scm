import { randomUUID } from 'crypto';
import { InvoiceStatus, NotificationType, Prisma } from '@prisma/client';
import { prisma } from '../prisma/client';
import { ApiError } from '../utils/api-error';
import { reservationService } from './reservation.service';
import { computeTotals, CURRENCY } from '../config/billing';
import { notFoundError } from '../utils/errors';
import {
  GenerateInvoiceInput,
  ListInvoicesQuery,
  RecordPaymentInput,
} from '../validators/invoice.validators';
import { logger } from '../utils/logger';
import sendEmail from '../providers/email.provider';
import { renderEmail } from '../providers/email-template';
import { renderInvoicePdf } from './invoice-pdf.service';
import { auditService, AuditAction, AuditEntity } from './audit.service';
import { notificationService } from './notification.service';

const invoiceInclude = {
  items: true,
  payments: true,
  reservation: { include: { guest: true } },
} satisfies Prisma.InvoiceInclude;

export const invoiceService = {
  async generate(input: GenerateInvoiceInput, issuedById: number) {
    const { reservationId, folioItemIds, billedTo } = input;
    const reservation = await reservationService.findById(reservationId);

    const folio = await prisma.folio.findUnique({
      where: { reservationId },
      include: { items: { where: { invoiceId: null } } },
    });

    if (!folio) throw notFoundError('Folio');
    if (folio.items.length === 0)
      throw new ApiError(400, 'No uninvoiced charges on this folio', 'FOLIO_EMPTY');

    let items = folio.items;
    if (folioItemIds) {
      const available = new Set(folio.items.map((i) => i.id));
      const invalid = folioItemIds.filter((id) => !available.has(id));
      if (invalid.length)
        throw new ApiError(
          400,
          `These charges are not on this folio or are already invoiced: ${invalid.join(', ')}`,
          'INVALID_FOLIO_ITEMS',
        );
      items = folio.items.filter((i) => folioItemIds.includes(i.id));
    }

    const invoice = await prisma.$transaction((tx) =>
      this.createInvoiceInTx(
        tx,
        {
          folioId: folio.id,
          reservationId,
          billedTo: billedTo ?? reservation.guest.fullName,
          items,
        },
        issuedById,
      ),
    );

    await auditService.record({
      userId: issuedById,
      action: AuditAction.CREATE,
      entity: AuditEntity.INVOICE,
      entityId: invoice.id,
      summary: `Invoice ${invoice.number} issued`,
      after: {
        number: invoice.number,
        total: invoice.total.toString(),
        reservationId: invoice.reservationId,
      },
    });

    await notificationService.notify({
      type: NotificationType.INVOICE_ISSUED,
      title: `Invoice ${invoice.number} issued`,
      body: `${invoice.billedTo} was invoiced ${invoice.total.toString()} ${invoice.currency}`,
      link: `/billing?invoiceId=${invoice.id}`,
      entity: AuditEntity.INVOICE,
      entityId: invoice.id,
      actorId: issuedById,
    });

    return invoice;
  },

  // Shared invoice-creation step so generate() and checkout finalize() build invoices identically.
  async createInvoiceInTx(
    tx: Prisma.TransactionClient,
    params: {
      folioId: number;
      reservationId: number;
      billedTo: string;
      items: { id: number; amount: Prisma.Decimal }[];
    },
    issuedById: number,
  ) {
    const totals = computeTotals(params.items.map((i) => i.amount));
    const draft = await tx.invoice.create({
      data: {
        number: `TMP-${randomUUID()}`,
        folioId: params.folioId,
        reservationId: params.reservationId,
        billedTo: params.billedTo,
        currency: CURRENCY,
        subtotal: totals.subtotal,
        serviceCharge: totals.serviceCharge,
        vat: totals.vat,
        total: totals.total,
        issuedById,
        status: InvoiceStatus.ISSUED,
      },
    });

    const number = `INV-${new Date().getFullYear()}-${String(draft.id).padStart(6, '0')}`;
    return tx.invoice.update({
      where: { id: draft.id },
      data: { number, items: { connect: params.items.map((i) => ({ id: i.id })) } },
      include: invoiceInclude,
    });
  },

  async findById(id: number) {
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: invoiceInclude,
    });

    if (!invoice) throw notFoundError('Invoice');
    return invoice;
  },

  async findAll(query: ListInvoicesQuery) {
    const { page, limit, reservationId, status, search } = query;

    const where: Prisma.InvoiceWhereInput = {};
    if (reservationId) where.reservationId = reservationId;
    if (status) where.status = status;
    if (search)
      where.OR = [
        { number: { contains: search, mode: 'insensitive' } },
        { reservation: { guest: { fullName: { contains: search, mode: 'insensitive' } } } },
      ];

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: invoiceInclude,
        orderBy: { issuedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.invoice.count({ where }),
    ]);

    return { data, meta: { page, limit, total } };
  },

  async recordPayment(invoiceId: number, input: RecordPaymentInput, recordedById: number) {
    const invoice = await this.findById(invoiceId);

    if (invoice.status === InvoiceStatus.VOID)
      throw new ApiError(409, 'Cannot record a payment on a void invoice', 'INVOICE_VOID');

    const amountPaid = invoice.payments
      .filter((p) => p.status === 'COMPLETED')
      .reduce((sum, p) => sum.add(p.amount), new Prisma.Decimal(0));

    const balance = invoice.total.sub(amountPaid);
    const amount = new Prisma.Decimal(input.amount);

    if (amount.gt(balance))
      throw new ApiError(
        400,
        `Payment exceeds the outstanding balance of ${balance.toFixed(2)}`,
        'OVERPAYMENT',
      );

    const fullySettled = amountPaid.add(amount).gte(invoice.total);
    const { folioId } = invoice;

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          folioId,
          invoiceId,
          amount,
          method: input.method,
          reference: input.reference,
          recordedById,
        },
      });

      const invoice = await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          status: fullySettled ? InvoiceStatus.PAID : InvoiceStatus.PARTIALLY_PAID,
          paidAt: fullySettled ? new Date() : null,
        },
        include: invoiceInclude,
      });

      return { payment, invoice };
    });

    await auditService.record({
      userId: recordedById,
      action: AuditAction.CREATE,
      entity: AuditEntity.PAYMENT,
      entityId: result.payment.id,
      summary: `Payment of ${amount.toString()} recorded on invoice ${invoiceId}`,
      after: { invoiceId, amount: amount.toString(), method: input.method },
    });

    await notificationService.notify({
      type: NotificationType.PAYMENT_RECORDED,
      title: `Payment recorded on invoice ${result.invoice.number}`,
      body: `${amount.toString()} received by ${input.method}`,
      link: `/billing?invoiceId=${invoiceId}`,
      entity: AuditEntity.PAYMENT,
      entityId: result.payment.id,
      actorId: recordedById,
    });

    return result.invoice;
  },

  async void(id: number, userId: number) {
    const invoice = await this.findById(id);

    if (invoice.status === InvoiceStatus.VOID)
      throw new ApiError(409, 'Invoice is already void', 'INVOICE_VOID');

    const hasPayments = invoice.payments.some((p) => p.status === 'COMPLETED');
    if (hasPayments)
      throw new ApiError(
        409,
        'Cannot void an invoice with recorded payments; refund it instead',
        'INVOICE_HAS_PAYMENTS',
      );

    const voided = await prisma.$transaction(async (tx) => {
      await tx.folioItem.updateMany({
        where: { invoiceId: id },
        data: { invoiceId: null },
      });

      return tx.invoice.update({
        where: { id },
        data: { status: InvoiceStatus.VOID, paidAt: null },
        include: invoiceInclude,
      });
    });

    await auditService.record({
      userId,
      action: AuditAction.STATUS_CHANGE,
      entity: AuditEntity.INVOICE,
      entityId: id,
      summary: `Invoice ${invoice.number} voided`,
      before: { status: invoice.status },
      after: { status: InvoiceStatus.VOID },
    });

    await notificationService.notify({
      type: NotificationType.INVOICE_VOIDED,
      title: `Invoice ${invoice.number} voided`,
      body: `Invoice ${invoice.number} for ${invoice.billedTo} was voided`,
      link: `/billing?invoiceId=${id}`,
      entity: AuditEntity.INVOICE,
      entityId: id,
      actorId: userId,
    });

    return voided;
  },

  async stats() {
    const [byStatus, revenue, unbilledFolios] = await Promise.all([
      prisma.invoice.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.invoice.aggregate({
        _sum: { total: true },
        where: { status: { not: InvoiceStatus.VOID } },
      }),
      prisma.reservation.count({
        where: { folio: { items: { some: { invoiceId: null } } } },
      }),
    ]);

    const count = (s: InvoiceStatus) => byStatus.find((r) => r.status === s)?._count._all ?? 0;
    const paid = count(InvoiceStatus.PAID);
    const partiallyPaid = count(InvoiceStatus.PARTIALLY_PAID);
    const unpaid = count(InvoiceStatus.ISSUED);
    const issued = paid + partiallyPaid + unpaid;

    return {
      totalRevenue: (revenue._sum.total ?? new Prisma.Decimal(0)).toFixed(2),
      invoicesIssued: issued,
      paid,
      partiallyPaid,
      unpaid,
      unbilledFolios,
      partiallyPaidPct: issued ? Math.round((partiallyPaid / issued) * 100) : 0,
    };
  },

  async recentPayments(limit = 5) {
    const payments = await prisma.payment.findMany({
      where: { invoiceId: { not: null } },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { invoice: { include: { reservation: { include: { guest: true } } } } },
    });

    return payments.map((p) => ({
      id: p.id,
      guest: p.invoice!.reservation.guest.fullName,
      invoice: p.invoice!.number,
      amount: p.amount.toFixed(2),
      method: p.method,
      at: p.createdAt,
    }));
  },

  async sendReceipt(invoiceId: number) {
    const invoice = await this.findById(invoiceId);
    const email = invoice.reservation.guest.email;
    if (!email) {
      logger.info(`No email on file for ${invoice.number}; skipping receipt`);
      return;
    }
    const pdf = await renderInvoicePdf(invoice);
    const total = `${invoice.total} ${invoice.currency}`;
    await sendEmail(
      email,
      `Your receipt - ${invoice.number}`,
      `Thank you for staying with us. Total: ${total}.`,
      renderEmail({
        heading: 'Thank you for staying with us',
        greeting: `Hello ${invoice.reservation.guest.fullName},`,
        intro: `Your receipt for invoice ${invoice.number} is attached.`,
        note: `Total ${total}. We hope to welcome you back soon.`,
      }),
      [{ filename: `${invoice.number}.pdf`, content: pdf }],
    );
  },
};
