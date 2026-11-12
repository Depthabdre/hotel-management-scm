import {
  InvoiceStatus,
  NotificationType,
  Payment,
  Prisma,
  ReservationStatus,
} from '@prisma/client';
import { prisma } from '../prisma/client';
import { ApiError } from '../utils/api-error';
import { computeTotals } from '../config/billing';
import { reservationService } from './reservation.service';
import { invoiceService } from './invoice.service';
import { emitRoomStatus, emitTaskCreated } from '../sockets/emit';
import { auditService, AuditAction, AuditEntity } from './audit.service';
import { notificationService } from './notification.service';
import { logger } from '../utils/logger';
import { FinalizeCheckoutInput } from '../validators/reservation.validators';

const zero = () => new Prisma.Decimal(0);
const completedPaid = (payments: Payment[]) =>
  payments.filter((p) => p.status === 'COMPLETED').reduce((sum, p) => sum.add(p.amount), zero());

export const checkoutService = {
  // Server-computed money snapshot for the payment modal. No client-side math.
  async summary(reservationId: number) {
    await reservationService.findById(reservationId);

    const folio = await prisma.folio.findUnique({
      where: { reservationId },
      include: { items: true },
    });
    if (!folio) throw new ApiError(404, 'Folio not found', 'FOLIO_NOT_FOUND');

    const invoices = await prisma.invoice.findMany({
      where: { reservationId, status: { not: InvoiceStatus.VOID } },
      include: { payments: true },
    });

    const uninvoiced = folio.items.filter((i) => i.invoiceId === null);
    // Preview of the invoice finalize will create from the not-yet-invoiced items.
    const projected = computeTotals(uninvoiced.map((i) => i.amount));

    // Breakdown is the full itemized bill (issued invoices + uninvoiced preview) so it stays
    // stable after partial/split billing; only totalPaid/remainingBalance move with payments.
    const subtotal = invoices.reduce((s, inv) => s.add(inv.subtotal), projected.subtotal);
    const serviceCharge = invoices.reduce(
      (s, inv) => s.add(inv.serviceCharge),
      projected.serviceCharge,
    );
    const vat = invoices.reduce((s, inv) => s.add(inv.vat), projected.vat);
    const totalCharges = subtotal.add(serviceCharge).add(vat);
    // Every payment lives on the folio, so one sum covers invoice payments and deposits alike.
    const paid = await prisma.payment.aggregate({
      where: { folioId: folio.id, status: 'COMPLETED' },
      _sum: { amount: true },
    });
    const totalPaid = paid._sum.amount ?? zero();
    const remainingBalance = totalCharges.sub(totalPaid);
    const unpaidInvoiceCount = invoices.filter((inv) =>
      inv.total.sub(completedPaid(inv.payments)).gt(0),
    ).length;

    return {
      subtotal: subtotal.toFixed(2),
      serviceCharge: serviceCharge.toFixed(2),
      vat: vat.toFixed(2),
      totalCharges: totalCharges.toFixed(2),
      totalPaid: totalPaid.toFixed(2),
      remainingBalance: remainingBalance.toFixed(2),
      uninvoicedItemCount: uninvoiced.length,
      unpaidInvoiceCount,
    };
  },

  // Atomic: invoice uninvoiced items, distribute the payment oldest-invoice-first, and
  // check the guest out only when the balance reaches zero. Payment is optional.
  async finalize(reservationId: number, input: FinalizeCheckoutInput, userId: number) {
    const reservation = await reservationService.findById(reservationId);
    if (reservation.status !== ReservationStatus.CHECKED_IN)
      throw new ApiError(
        409,
        `Cannot check out a ${reservation.status} reservation`,
        'INVALID_STATUS_TRANSITION',
      );

    const folio = await prisma.folio.findUnique({
      where: { reservationId },
      include: { items: { where: { invoiceId: null } } },
    });
    if (!folio) throw new ApiError(404, 'Folio not found', 'FOLIO_NOT_FOUND');
    const uninvoiced = folio.items;

    const existing = await prisma.invoice.findMany({
      where: { reservationId, status: { not: InvoiceStatus.VOID } },
      include: { payments: true },
    });
    const existingBalance = existing.reduce(
      (s, inv) => s.add(inv.total.sub(completedPaid(inv.payments))),
      zero(),
    );
    const projectedTotal = computeTotals(uninvoiced.map((i) => i.amount)).total;
    const depositTotal =
      (
        await prisma.payment.aggregate({
          where: { folioId: folio.id, invoiceId: null, status: 'COMPLETED' },
          _sum: { amount: true },
        })
      )._sum.amount ?? zero();
    const rawBalance = existingBalance.add(projectedTotal).sub(depositTotal);
    const balanceBefore = rawBalance.lt(0) ? zero() : rawBalance;

    const amount = input.payment ? new Prisma.Decimal(input.payment.amount) : zero();
    if (amount.gt(balanceBefore))
      throw new ApiError(
        400,
        `Payment exceeds the outstanding balance of ${balanceBefore.toFixed(2)}`,
        'OVERPAYMENT',
      );

    const result = await prisma.$transaction(async (tx) => {
      let invoiceId: number | null = null;
      if (uninvoiced.length) {
        const created = await invoiceService.createInvoiceInTx(
          tx,
          {
            folioId: folio.id,
            reservationId,
            billedTo: reservation.guest.fullName,
            items: uninvoiced,
          },
          userId,
        );
        invoiceId = created.id;
      }

      const forDeposit = await tx.invoice.findMany({
        where: { reservationId, status: { not: InvoiceStatus.VOID } },
        orderBy: { issuedAt: 'asc' },
        select: { id: true },
      });
      if (forDeposit.length)
        await tx.payment.updateMany({
          where: { folioId: folio.id, invoiceId: null, status: 'COMPLETED' },
          data: { invoiceId: forDeposit[0].id },
        });

      const payments: { id: number; invoiceId: number; amount: string }[] = [];
      if (amount.gt(0)) {
        const open = await tx.invoice.findMany({
          where: { reservationId, status: { not: InvoiceStatus.VOID } },
          include: { payments: true },
          orderBy: { issuedAt: 'asc' },
        });
        let remaining = amount;
        for (const inv of open) {
          if (remaining.lte(0)) break;
          const paid = completedPaid(inv.payments);
          const balance = inv.total.sub(paid);
          if (balance.lte(0)) continue;
          const pay = remaining.lt(balance) ? remaining : balance;
          const payment = await tx.payment.create({
            data: {
              folioId: folio.id,
              invoiceId: inv.id,
              amount: pay,
              method: input.payment!.method,
              reference: input.payment!.reference,
              recordedById: userId,
            },
          });
          payments.push({ id: payment.id, invoiceId: inv.id, amount: pay.toFixed(2) });
          remaining = remaining.sub(pay);
        }
      }

      const after = await tx.invoice.findMany({
        where: { reservationId, status: { not: InvoiceStatus.VOID } },
        include: { payments: true },
      });
      for (const inv of after) {
        const paid = completedPaid(inv.payments);
        const fullyPaid = paid.gte(inv.total);
        await tx.invoice.update({
          where: { id: inv.id },
          data: {
            status: fullyPaid
              ? InvoiceStatus.PAID
              : paid.gt(0)
                ? InvoiceStatus.PARTIALLY_PAID
                : InvoiceStatus.ISSUED,
            paidAt: fullyPaid ? new Date() : null,
          },
        });
      }

      const totalRemaining = after.reduce(
        (s, inv) => s.add(inv.total.sub(completedPaid(inv.payments))),
        zero(),
      );
      const settled = totalRemaining.lte(0);

      const checkout = settled
        ? await reservationService.checkOutInTx(tx, reservation, userId)
        : null;

      return { invoiceId, payments, totalRemaining, settled, checkout };
    });

    // sockets and audit after the transaction commits
    if (result.invoiceId)
      await auditService.record({
        userId,
        action: AuditAction.CREATE,
        entity: AuditEntity.INVOICE,
        entityId: result.invoiceId,
        summary: `Invoice issued on checkout for reservation ${reservationId}`,
      });
    for (const p of result.payments)
      await auditService.record({
        userId,
        action: AuditAction.CREATE,
        entity: AuditEntity.PAYMENT,
        entityId: p.id,
        summary: `Payment of ${p.amount} recorded on invoice ${p.invoiceId}`,
        after: { invoiceId: p.invoiceId, amount: p.amount, method: input.payment?.method },
      });
    if (result.settled && result.checkout) {
      emitRoomStatus(result.checkout.reservation.room);
      emitTaskCreated(result.checkout.task);
      await auditService.record({
        userId,
        action: AuditAction.STATUS_CHANGE,
        entity: AuditEntity.RESERVATION,
        entityId: reservationId,
        summary: `Reservation ${reservationId} checked out`,
        before: { status: ReservationStatus.CHECKED_IN },
        after: { status: ReservationStatus.CHECKED_OUT },
      });

      const room = result.checkout.reservation.room;
      await notificationService.notify({
        type: NotificationType.GUEST_CHECKED_OUT,
        title: `Room ${room.number} needs cleaning`,
        body: `Reservation ${reservationId} checked out and a cleaning task was raised`,
        link: `/housekeeping?taskId=${result.checkout.task.id}`,
        entity: AuditEntity.RESERVATION,
        entityId: reservationId,
        actorId: userId,
      });
    }

    if (result.invoiceId) {
      await notificationService.notify({
        type: NotificationType.INVOICE_ISSUED,
        title: `Invoice issued for reservation ${reservationId}`,
        body: `Invoice ${result.invoiceId} was issued on checkout`,
        link: `/billing?invoiceId=${result.invoiceId}`,
        entity: AuditEntity.INVOICE,
        entityId: result.invoiceId,
        actorId: userId,
      });

      void invoiceService
        .sendReceipt(result.invoiceId)
        .catch((e) => logger.error('Checkout receipt email failed', e));
    }

    const invoice = result.invoiceId ? await invoiceService.findById(result.invoiceId) : null;
    return {
      settled: result.settled,
      remainingBalance: result.totalRemaining.toFixed(2),
      invoice,
      checkout: result.checkout,
    };
  },
};
