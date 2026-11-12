import { FolioItem, Guest, Invoice, Payment, Prisma, Reservation } from '@prisma/client';

export type InvoiceWithRelations = Invoice & {
  items: FolioItem[];
  payments: Payment[];
  reservation: Reservation & { guest: Guest };
};

export function serializeInvoice(inv: InvoiceWithRelations) {
  const { items, payments, reservation, ...rest } = inv;

  const amountPaid = payments
    .filter((p) => p.status === 'COMPLETED')
    .reduce((sum, p) => sum.add(p.amount), new Prisma.Decimal(0));

  return {
    ...rest,
    amountPaid: amountPaid.toFixed(2),
    balance: inv.total.sub(amountPaid).toFixed(2),
    guest: {
      id: reservation.guest.id,
      fullName: reservation.guest.fullName,
    },
    items: items.map((i) => ({
      id: i.id,
      description: i.description,
      category: i.category,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      amount: i.amount,
    })),
    payments: payments.map((p) => ({
      id: p.id,
      amount: p.amount,
      method: p.method,
      status: p.status,
      reference: p.reference,
      createdAt: p.createdAt,
    })),
  };
}
