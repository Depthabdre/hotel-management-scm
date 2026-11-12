import { Role } from '@prisma/client';
import request from 'supertest';
import app from '../../src/app';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';

const suffix = Date.now();
const actorEmail = `checkout-actor-${suffix}@example.com`;

let token: string;
let actorId: number;
let guestId: number;
const roomIds: number[] = [];
const reservationIds: number[] = [];

async function seed(
  opts: { status?: 'CHECKED_IN' | 'CONFIRMED'; withFolio?: boolean; items?: number[] } = {},
) {
  const room = await prisma.room.create({
    data: {
      number: `CO-${suffix}-${roomIds.length}`,
      floor: 1,
      roomTypeId: await roomTypeId('Deluxe'),
      status: 'OCCUPIED',
      active: true,
    },
  });
  roomIds.push(room.id);

  const reservation = await prisma.reservation.create({
    data: {
      checkIn: new Date('2035-02-01'),
      checkOut: new Date('2035-02-03'),
      roomId: room.id,
      guestId,
      createdById: actorId,
      totalAmount: 6000,
      status: opts.status ?? 'CHECKED_IN',
    },
  });
  reservationIds.push(reservation.id);

  if (opts.withFolio ?? true) {
    await prisma.folio.create({
      data: {
        reservationId: reservation.id,
        status: 'OPEN',
        items: {
          create: (opts.items ?? [3000, 700]).map((amount, idx) => ({
            description: `Item ${idx}`,
            amount,
            category: idx === 0 ? 'ROOM' : 'MINIBAR',
          })),
        },
      },
    });
  }
  return { roomId: room.id, reservationId: reservation.id };
}

beforeAll(async () => {
  const actor = await prisma.user.create({
    data: {
      firstName: 'C',
      lastName: 'O',
      email: actorEmail,
      password: 'x',
      role: Role.FRONT_DESK,
    },
  });
  actorId = actor.id;
  token = signAccessToken({ sub: actorId, role: Role.FRONT_DESK });
  const guest = await prisma.guest.create({
    data: { fullName: `Checkout Guest ${suffix}`, phone: `0912${suffix.toString().slice(-6)}` },
  });
  guestId = guest.id;
});

afterAll(async () => {
  await prisma.payment.deleteMany({
    where: { invoice: { reservationId: { in: reservationIds } } },
  });
  await prisma.folioItem.deleteMany({
    where: { folio: { reservationId: { in: reservationIds } } },
  });
  await prisma.invoice.deleteMany({ where: { reservationId: { in: reservationIds } } });
  await prisma.folio.deleteMany({ where: { reservationId: { in: reservationIds } } });
  await prisma.houseKeepingTask.deleteMany({ where: { roomId: { in: roomIds } } });
  await prisma.reservation.deleteMany({ where: { id: { in: reservationIds } } });
  await prisma.room.deleteMany({ where: { id: { in: roomIds } } });
  await prisma.guest.deleteMany({ where: { id: guestId } });
  await prisma.user.deleteMany({ where: { id: actorId } });
  await prisma.$disconnect();
});

describe('GET /api/v1/reservations/:id/checkout-summary', () => {
  it('returns the server-computed balance', async () => {
    const { reservationId } = await seed({ items: [3000, 700] });
    const res = await request(app)
      .get(`/api/v1/reservations/${reservationId}/checkout-summary`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      subtotal: '3700.00',
      serviceCharge: '370.00',
      vat: '610.50',
      totalCharges: '4680.50',
      totalPaid: '0.00',
      remainingBalance: '4680.50',
      uninvoicedItemCount: 2,
      unpaidInvoiceCount: 0,
    });
  });

  it('keeps the full itemized breakdown after a partial payment', async () => {
    const { reservationId } = await seed({ items: [3000, 700] });
    await request(app)
      .post(`/api/v1/reservations/${reservationId}/finalize-checkout`)
      .set('Authorization', `Bearer ${token}`)
      .send({ payment: { amount: 1000, method: 'CASH' } });

    const res = await request(app)
      .get(`/api/v1/reservations/${reservationId}/checkout-summary`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    // charges stay full even though every item is now invoiced; only paid/balance move
    expect(res.body.data).toMatchObject({
      subtotal: '3700.00',
      serviceCharge: '370.00',
      vat: '610.50',
      totalCharges: '4680.50',
      totalPaid: '1000.00',
      remainingBalance: '3680.50',
      uninvoicedItemCount: 0,
      unpaidInvoiceCount: 1,
    });
  });

  it('404 when the folio does not exist', async () => {
    const { reservationId } = await seed({ withFolio: false });
    const res = await request(app)
      .get(`/api/v1/reservations/${reservationId}/checkout-summary`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('FOLIO_NOT_FOUND');
  });
});

describe('POST /api/v1/reservations/:id/finalize-checkout', () => {
  it('full payment settles and checks out atomically', async () => {
    const { reservationId, roomId } = await seed({ items: [3000, 700] });
    const res = await request(app)
      .post(`/api/v1/reservations/${reservationId}/finalize-checkout`)
      .set('Authorization', `Bearer ${token}`)
      .send({ payment: { amount: 4680.5, method: 'CASH' } });

    expect(res.status).toBe(200);
    expect(res.body.data.settled).toBe(true);
    expect(res.body.data.remainingBalance).toBe('0.00');
    expect(res.body.data.reservation.status).toBe('CHECKED_OUT');
    expect(res.body.data.housekeepingTask).toBeDefined();
    expect(res.body.data.invoice.status).toBe('PAID');

    const [reservation, room, folio] = await Promise.all([
      prisma.reservation.findUnique({ where: { id: reservationId } }),
      prisma.room.findUnique({ where: { id: roomId } }),
      prisma.folio.findUnique({ where: { reservationId } }),
    ]);
    expect(reservation?.status).toBe('CHECKED_OUT');
    expect(room?.status).toBe('CLEANING');
    expect(folio?.status).toBe('CLOSED');
  });

  it('partial payment keeps the guest checked in', async () => {
    const { reservationId } = await seed({ items: [3000, 700] });
    const res = await request(app)
      .post(`/api/v1/reservations/${reservationId}/finalize-checkout`)
      .set('Authorization', `Bearer ${token}`)
      .send({ payment: { amount: 1000, method: 'CASH' } });

    expect(res.status).toBe(200);
    expect(res.body.data.settled).toBe(false);
    expect(res.body.data.remainingBalance).toBe('3680.50');
    expect(res.body.data.reservation).toBeUndefined();
    expect(res.body.data.invoice.status).toBe('PARTIALLY_PAID');

    const reservation = await prisma.reservation.findUnique({ where: { id: reservationId } });
    expect(reservation?.status).toBe('CHECKED_IN');
  });

  it('finalizes a zero-balance folio with no payment', async () => {
    const { reservationId } = await seed({ items: [] });
    const res = await request(app)
      .post(`/api/v1/reservations/${reservationId}/finalize-checkout`)
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.data.settled).toBe(true);
    expect(res.body.data.reservation.status).toBe('CHECKED_OUT');
  });

  it('rejects overpayment (400)', async () => {
    const { reservationId } = await seed({ items: [3000, 700] });
    const res = await request(app)
      .post(`/api/v1/reservations/${reservationId}/finalize-checkout`)
      .set('Authorization', `Bearer ${token}`)
      .send({ payment: { amount: 999999, method: 'CASH' } });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('OVERPAYMENT');
  });

  it('rejects a non-checked-in reservation (409)', async () => {
    const { reservationId } = await seed({ status: 'CONFIRMED', withFolio: false });
    const res = await request(app)
      .post(`/api/v1/reservations/${reservationId}/finalize-checkout`)
      .set('Authorization', `Bearer ${token}`)
      .send({ payment: { amount: 100, method: 'CASH' } });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INVALID_STATUS_TRANSITION');
  });
});
