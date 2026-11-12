import { PaymentMethod, ReservationStatus } from '@prisma/client';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { bookingService } from '../../src/services/booking.service';
import {
  toMinorUnits,
  MIN_MINOR_UNITS,
  MAX_MINOR_UNITS,
  telegramPayments,
} from '../../src/providers/telegram-payments.provider';

const suffix = Date.now();
const tag = `TP${suffix}`.slice(0, 10);

let roomId: number;
let guestId: number;
let staffId: number;

const makePending = async (total: string) => {
  const reservation = await prisma.reservation.create({
    data: {
      roomId,
      guestId,
      createdById: staffId,
      checkIn: new Date('2035-05-01'),
      checkOut: new Date('2035-05-03'),
      adults: 1,
      source: 'ONLINE',
      status: ReservationStatus.PENDING,
      totalAmount: total,
    },
  });
  return { id: reservation.id, payload: `HMS-${reservation.id}-abcd1234` };
};

beforeAll(async () => {
  staffId = (await prisma.user.findFirstOrThrow()).id;
  const room = await prisma.room.create({
    data: { number: tag, floor: 1, roomTypeId: await roomTypeId('Deluxe'), active: true },
  });
  roomId = room.id;
  const guest = await prisma.guest.create({
    data: { fullName: tag, phone: `+2519${tag}`, idType: 'PASSPORT', idCode: tag },
  });
  guestId = guest.id;
});

afterAll(async () => {
  const ids = (await prisma.reservation.findMany({ where: { roomId } })).map((r) => r.id);
  await prisma.payment.deleteMany({ where: { folio: { reservationId: { in: ids } } } });
  await prisma.folio.deleteMany({ where: { reservationId: { in: ids } } });
  await prisma.reservation.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { id: roomId } });
  await prisma.guest.deleteMany({ where: { id: guestId } });
  await prisma.$disconnect();
});

describe('minor units', () => {
  it('converts birr to the units Telegram quotes in', () => {
    expect(toMinorUnits('4000.00')).toBe(400000);
    expect(toMinorUnits('132.53')).toBe(MIN_MINOR_UNITS);
  });

  it('rounds rather than truncating, so a cent is never lost', () => {
    expect(toMinorUnits('0.015')).toBe(2);
    expect(toMinorUnits(1234.567)).toBe(123457);
  });
});

describe('pre-checkout guard', () => {
  it('approves a pending booking quoted at the same amount', async () => {
    const { payload } = await makePending('4000');
    await expect(bookingService.checkStillPayable(payload, 400000)).resolves.toMatchObject({
      ok: true,
    });
  });

  it('refuses when the amount does not match what we quoted', async () => {
    const { payload } = await makePending('4000');
    const check = await bookingService.checkStillPayable(payload, 100);

    expect(check.ok).toBe(false);
    expect(check.reason).toMatch(/price changed/i);
  });

  it('refuses a booking whose hold already expired', async () => {
    const { id, payload } = await makePending('4000');
    await prisma.reservation.update({
      where: { id },
      data: { status: ReservationStatus.CANCELLED },
    });

    const check = await bookingService.checkStillPayable(payload, 400000);
    expect(check.ok).toBe(false);
    expect(check.reason).toMatch(/expired/i);
  });

  it('refuses a booking that is already paid for', async () => {
    const { id, payload } = await makePending('4000');
    await prisma.reservation.update({
      where: { id },
      data: { status: ReservationStatus.CONFIRMED },
    });

    const check = await bookingService.checkStillPayable(payload, 400000);
    expect(check.ok).toBe(false);
    expect(check.reason).toMatch(/already been paid/i);
  });

  it('refuses a reference we did not issue', async () => {
    const check = await bookingService.checkStillPayable('not-a-reference', 400000);
    expect(check.ok).toBe(false);
  });
});

describe('settling a telegram payment', () => {
  it('confirms the booking and records the charge against the folio', async () => {
    const { id, payload } = await makePending('4000');

    const result = await bookingService.settleTelegramPayment(payload, 'tg_charge_1');
    expect(result).toMatchObject({ status: ReservationStatus.CONFIRMED, alreadySettled: false });

    const payment = await prisma.payment.findFirst({ where: { reference: 'tg_charge_1' } });
    expect(payment?.method).toBe(PaymentMethod.TELEGRAM);
    expect(payment?.amount.toFixed(2)).toBe('4000.00');

    const after = await prisma.reservation.findUnique({ where: { id } });
    expect(after?.status).toBe(ReservationStatus.CONFIRMED);
  });

  it('is idempotent, so a replayed update cannot charge the folio twice', async () => {
    const { payload } = await makePending('4000');

    await bookingService.settleTelegramPayment(payload, 'tg_charge_2');
    const second = await bookingService.settleTelegramPayment(payload, 'tg_charge_2');

    expect(second.alreadySettled).toBe(true);
    const payments = await prisma.payment.findMany({ where: { reference: 'tg_charge_2' } });
    expect(payments).toHaveLength(1);
  });

  it('rejects a payload for a booking that does not exist', async () => {
    await expect(bookingService.settleTelegramPayment('HMS-99999999-aa', 'x')).rejects.toThrow(
      /not found/i,
    );
  });
});

describe('the amount the provider will actually take', () => {
  const minor = (birr: string) => toMinorUnits(birr);

  it('refuses a stay above the provider ceiling before Telegram does', async () => {
    await expect(
      telegramPayments.createInvoiceLink({
        title: 'Too much',
        description: 'x',
        payload: 'HMS-1-a',
        amount: '105000.00',
      }),
    ).rejects.toThrow(/capped at/i);
  });

  it('refuses one below the floor', async () => {
    await expect(
      telegramPayments.createInvoiceLink({
        title: 'Too little',
        description: 'x',
        payload: 'HMS-1-a',
        amount: '50.00',
      }),
    ).rejects.toThrow(/smallest payment/i);
  });

  it('says what to do instead rather than showing a provider code', async () => {
    const error = await telegramPayments
      .sendInvoice(1, { title: 'x', description: 'x', payload: 'p', amount: '200000.00' })
      .catch((e: Error) => e.message);

    expect(error).toMatch(/shorten the stay|front desk/i);
    expect(error).not.toMatch(/CURRENCY_TOTAL_AMOUNT_INVALID/);
  });

  it('allows what the provider does take', () => {
    expect(minor('100000.00')).toBeLessThanOrEqual(MAX_MINOR_UNITS);
    expect(minor('100500.00')).toBeGreaterThan(MAX_MINOR_UNITS);
  });
});
