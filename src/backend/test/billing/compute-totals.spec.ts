import { Prisma } from '@prisma/client';
import { computeTotals } from '../../src/config/billing';

const d = (v: string) => new Prisma.Decimal(v);

describe('computeTotals', () => {
  it('applies 10% service then 15% VAT on subtotal+service', () => {
    const t = computeTotals([d('12000')]);
    expect(t.subtotal.toFixed(2)).toBe('12000.00');
    expect(t.serviceCharge.toFixed(2)).toBe('1200.00');
    expect(t.vat.toFixed(2)).toBe('1980.00'); // (12000 + 1200) * 0.15
    expect(t.total.toFixed(2)).toBe('15180.00');
  });

  it('sums multiple items with no float drift', () => {
    const t = computeTotals([d('0.10'), d('0.20')]);
    expect(t.subtotal.toFixed(2)).toBe('0.30'); // not 0.30000000000000004
  });

  it('is zero for an empty list', () => {
    expect(computeTotals([]).total.toFixed(2)).toBe('0.00');
  });
});
