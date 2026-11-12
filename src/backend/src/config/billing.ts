import { Prisma } from '@prisma/client';

export const VAT_RATE = new Prisma.Decimal('0.15'); // 15%
export const SERVICE_RATE = new Prisma.Decimal('0.10'); // 10%
export const CURRENCY = 'ETB';

export interface InvoiceTotals {
  subtotal: Prisma.Decimal;
  serviceCharge: Prisma.Decimal;
  vat: Prisma.Decimal;
  total: Prisma.Decimal;
}

const round2 = (d: Prisma.Decimal) => d.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

export function computeTotals(amounts: Prisma.Decimal[]): InvoiceTotals {
  const subtotal = round2(amounts.reduce((sum, a) => sum.add(a), new Prisma.Decimal(0)));
  const serviceCharge = round2(subtotal.mul(SERVICE_RATE));
  const vat = round2(subtotal.add(serviceCharge).mul(VAT_RATE));
  const total = round2(subtotal.add(serviceCharge).add(vat));
  return { subtotal, serviceCharge, vat, total };
}
