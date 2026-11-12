import { Role, ReservationStatus } from '@prisma/client';
import request from 'supertest';
import app from '../../src/app';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';

const suffix = Date.now();
const actorEmail = `prepay-${suffix}@example.com`;

let token: string;
let actorId: number;
let guestId: number;
const roomIds: number[] = [];
const reservationIds: number[] = [];

async function seed(opts: { status: ReservationStatus; withFolio?: boolean }) {
  const room = await prisma.room.create({
    data: {
      number: `PP-${suffix}-${roomIds.length}`,
      floor: 1,
      roomTypeId: await roomTypeId('Deluxe'),
      status: opts.status === 'CHECKED_IN' ? 'OCCUPIED' : 'AVAILABLE',
      active: true,
    },
  });
  roomIds.push(room.id);
  const reservation = await prisma.reservation.create({
    data: {
      roomId: room.id,
      guestId,
      createdById: actorId,
      checkIn: new Date('2042-01-10'),
      checkOut: new Date('2042-01-12'),
      totalAmount: '8000',
      status: opts.status,
    },
  });
  reservationIds.push(reservation.id);
  if (opts.withFolio) {
    await prisma.folio.create({
      data: {
        reservationId: reservation.id,
        status: 'OPEN',
        items: { create: { description: 'Room charge', amount: '8000', category: 'ROOM' } },
      },
    });
  }
  return { roomId: room.id, reservationId: reservation.id };
}

beforeAll(async () => {
  const actor = await prisma.user.create({
    data: {
      firstName: 'P',
      lastName: 'P',
      email: actorEmail,
      password: 'x',
      role: Role.FRONT_DESK,
    },
  });
  actorId = actor.id;
  token = signAccessToken({ sub: actorId, role: Role.FRONT_DESK });
  const guest = await prisma.guest.create({
    data: { fullName: `Prepay Guest ${suffix}`, phone: `0915${suffix.toString().slice(-6)}` },
  });
  guestId = guest.id;
});

afterAll(async () => {
  await prisma.payment.deleteMany({
    where: { folio: { reservationId: { in: reservationIds } } },
  });
  await prisma.folioItem.deleteMany({
    where: { folio: { reservationId: { in: reservationIds } } },
  });
  await prisma.invoice.deleteMany({ where: { reservationId: { in: reservationIds } } });
  await prisma.folio.deleteMany({ where: { reservationId: { in: reservationIds } } });
  await prisma.reservation.deleteMany({ where: { id: { in: reservationIds } } });
  await prisma.houseKeepingTask.deleteMany({ where: { roomId: { in: roomIds } } });
  await prisma.room.deleteMany({ where: { id: { in: roomIds } } });
  await prisma.guest.deleteMany({ where: { id: guestId } });
  await prisma.user.deleteMany({ where: { id: actorId } });
  await prisma.$disconnect();
});

describe('POST /api/v1/reservations/:id/prepayment', () => {
  it('records a prepayment and confirms a pending reservation', async () => {
    const { reservationId } = await seed({ status: 'PENDING' });
    const res = await request(app)
      .post(`/api/v1/reservations/${reservationId}/prepayment`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 4000, method: 'CASH' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('CONFIRMED');

    const folio = await prisma.folio.findUnique({
      where: { reservationId },
      include: { payments: true },
    });
    const payment = folio?.payments[0];
    expect(payment).toMatchObject({ invoiceId: null, method: 'CASH' });
    expect(Number(payment?.amount)).toBe(4000);
  });

  it('rejects a prepayment on a checked-in reservation (409)', async () => {
    const { reservationId } = await seed({ status: 'CHECKED_IN', withFolio: true });
    const res = await request(app)
      .post(`/api/v1/reservations/${reservationId}/prepayment`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 1000, method: 'CASH' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INVALID_STATUS_TRANSITION');
  });

  it('rejects a prepayment above the reservation total (400)', async () => {
    const { reservationId } = await seed({ status: 'PENDING' });
    const res = await request(app)
      .post(`/api/v1/reservations/${reservationId}/prepayment`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 9000, method: 'CASH' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('OVERPAYMENT');
  });
});

describe('checkout credits a prepayment', () => {
  it('reduces the balance and pays the invoice with the deposit', async () => {
    const { reservationId } = await seed({ status: 'CHECKED_IN', withFolio: true });
    const folio = await prisma.folio.findUnique({ where: { reservationId } });
    await prisma.payment.create({
      data: { folioId: folio!.id, amount: '4000', method: 'CASH', recordedById: actorId },
    });

    // charges = computeTotals([8000]) => total 10120; deposit 4000 => remaining 6120
    const summary = await request(app)
      .get(`/api/v1/reservations/${reservationId}/checkout-summary`)
      .set('Authorization', `Bearer ${token}`);
    expect(summary.status).toBe(200);
    expect(summary.body.data.totalPaid).toBe('4000.00');
    expect(summary.body.data.remainingBalance).toBe('6120.00');

    const finalize = await request(app)
      .post(`/api/v1/reservations/${reservationId}/finalize-checkout`)
      .set('Authorization', `Bearer ${token}`)
      .send({ payment: { amount: 6120, method: 'CASH' } });

    expect(finalize.status).toBe(200);
    expect(finalize.body.data.settled).toBe(true);
    expect(finalize.body.data.remainingBalance).toBe('0.00');
    expect(finalize.body.data.invoice.status).toBe('PAID');
  });
});
