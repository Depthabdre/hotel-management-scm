import { Role, ReservationStatus } from '@prisma/client';
import request from 'supertest';
import app from '../../src/app';
import { signAccessToken } from '../../src/utils/jwt';
import { reservationService } from '../../src/services/reservation.service';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';

const suffix = Date.now();

let token: string;
let actorId: number;
let guestId: number;
const roomIds: number[] = [];
const reservationIds: number[] = [];

async function seed(opts: {
  status: ReservationStatus;
  checkIn: string;
  checkedIn?: boolean;
  notes?: string;
}) {
  const room = await prisma.room.create({
    data: {
      number: `NS-${suffix}-${roomIds.length}`,
      floor: 1,
      roomTypeId: await roomTypeId('Deluxe'),
      status: 'AVAILABLE',
      active: true,
    },
  });
  roomIds.push(room.id);
  const reservation = await prisma.reservation.create({
    data: {
      roomId: room.id,
      guestId,
      createdById: actorId,
      checkIn: new Date(opts.checkIn),
      checkOut: new Date(new Date(opts.checkIn).getTime() + 2 * 86400000),
      totalAmount: '8000',
      status: opts.status,
      notes: opts.notes,
      checkedInAt: opts.checkedIn ? new Date() : null,
    },
  });
  reservationIds.push(reservation.id);
  return reservation.id;
}

beforeAll(async () => {
  const actor = await prisma.user.create({
    data: {
      firstName: 'N',
      lastName: 'S',
      email: `noshow-${suffix}@example.com`,
      password: 'x',
      role: Role.FRONT_DESK,
    },
  });
  actorId = actor.id;
  token = signAccessToken({ sub: actorId, role: Role.FRONT_DESK });
  const guest = await prisma.guest.create({
    data: { fullName: `No-show Guest ${suffix}`, phone: `0916${suffix.toString().slice(-6)}` },
  });
  guestId = guest.id;
});

afterAll(async () => {
  await prisma.reservation.deleteMany({ where: { id: { in: reservationIds } } });
  await prisma.room.deleteMany({ where: { id: { in: roomIds } } });
  await prisma.guest.deleteMany({ where: { id: guestId } });
  await prisma.user.deleteMany({ where: { id: actorId } });
  await prisma.$disconnect();
});

describe('runNoShowSweep', () => {
  it('marks a lapsed CONFIRMED booking NO_SHOW and cancels a lapsed PENDING hold', async () => {
    const confirmed = await seed({ status: 'CONFIRMED', checkIn: '2020-01-10' });
    const pending = await seed({ status: 'PENDING', checkIn: '2020-01-10' });
    const future = await seed({ status: 'CONFIRMED', checkIn: '2099-01-10' });
    const arrived = await seed({ status: 'CONFIRMED', checkIn: '2020-01-10', checkedIn: true });

    await reservationService.runNoShowSweep();

    const rows = await prisma.reservation.findMany({
      where: { id: { in: [confirmed, pending, future, arrived] } },
    });
    const status = (id: number) => rows.find((r) => r.id === id)!.status;
    expect(status(confirmed)).toBe('NO_SHOW');
    expect(status(pending)).toBe('CANCELLED');
    expect(status(future)).toBe('CONFIRMED'); // not past the cutoff
    expect(status(arrived)).toBe('CONFIRMED'); // already checked in

    const cancelled = rows.find((r) => r.id === pending)!;
    expect(cancelled.notes).toContain('Auto-cancelled');
  });
});

describe('POST /api/v1/reservations/:id/reinstate', () => {
  it('reinstates a no-show back to CONFIRMED', async () => {
    const id = await seed({ status: 'NO_SHOW', checkIn: '2099-02-10' });
    const res = await request(app)
      .post(`/api/v1/reservations/${id}/reinstate`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('CONFIRMED');
  });

  it('rejects reinstating a reservation that is not a no-show (409)', async () => {
    const id = await seed({ status: 'CONFIRMED', checkIn: '2099-03-10' });
    const res = await request(app)
      .post(`/api/v1/reservations/${id}/reinstate`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INVALID_STATUS_TRANSITION');
  });
});
