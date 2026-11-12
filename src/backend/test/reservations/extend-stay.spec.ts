import { Role, ReservationStatus } from '@prisma/client';
import request from 'supertest';
import app from '../../src/app';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';

const suffix = Date.now();
const actorEmail = `extend-${suffix}@example.com`;

let token: string;
let actorId: number;
let guestId: number;
const roomIds: number[] = [];
const reservationIds: number[] = [];

async function seed(opts: {
  status: ReservationStatus;
  checkIn: string;
  checkOut: string;
  withFolio?: boolean;
  roomId?: number;
}) {
  let roomId = opts.roomId;
  if (!roomId) {
    const room = await prisma.room.create({
      data: {
        number: `EX-${suffix}-${roomIds.length}`,
        floor: 1,
        roomTypeId: await roomTypeId('Deluxe'),
        status: opts.status === 'CHECKED_IN' ? 'OCCUPIED' : 'AVAILABLE',
        active: true,
      },
    });
    roomId = room.id;
    roomIds.push(room.id);
  }

  const reservation = await prisma.reservation.create({
    data: {
      roomId,
      guestId,
      createdById: actorId,
      checkIn: new Date(opts.checkIn),
      checkOut: new Date(opts.checkOut),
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
  return { roomId, reservationId: reservation.id };
}

beforeAll(async () => {
  const actor = await prisma.user.create({
    data: {
      firstName: 'E',
      lastName: 'X',
      email: actorEmail,
      password: 'x',
      role: Role.FRONT_DESK,
    },
  });
  actorId = actor.id;
  token = signAccessToken({ sub: actorId, role: Role.FRONT_DESK });
  const guest = await prisma.guest.create({
    data: { fullName: `Extend Guest ${suffix}`, phone: `0914${suffix.toString().slice(-6)}` },
  });
  guestId = guest.id;
});

afterAll(async () => {
  await prisma.folioItem.deleteMany({
    where: { folio: { reservationId: { in: reservationIds } } },
  });
  await prisma.folio.deleteMany({ where: { reservationId: { in: reservationIds } } });
  await prisma.reservation.deleteMany({ where: { id: { in: reservationIds } } });
  await prisma.room.deleteMany({ where: { id: { in: roomIds } } });
  await prisma.guest.deleteMany({ where: { id: guestId } });
  await prisma.user.deleteMany({ where: { id: actorId } });
  await prisma.$disconnect();
});

describe('PATCH /api/v1/reservations/:id (confirmed edit rules)', () => {
  it('rejects a check-in change once CONFIRMED (400)', async () => {
    const { reservationId } = await seed({
      status: 'CONFIRMED',
      checkIn: '2041-01-10',
      checkOut: '2041-01-12',
    });
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ checkIn: '2041-01-09' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('CHECKIN_LOCKED');
  });
});

describe('PATCH /api/v1/reservations/:id/extend', () => {
  it('extends a checked-in stay and adds a folio charge', async () => {
    const { reservationId } = await seed({
      status: 'CHECKED_IN',
      checkIn: '2041-02-10',
      checkOut: '2041-02-12',
      withFolio: true,
    });
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}/extend`)
      .set('Authorization', `Bearer ${token}`)
      .send({ checkOut: '2041-02-14' });

    expect(res.status).toBe(200);
    expect(res.body.data.checkOut).toBe('2041-02-14');

    const roomItems = await prisma.folioItem.findMany({
      where: { folio: { reservationId }, category: 'ROOM' },
    });
    expect(roomItems).toHaveLength(2);

    const reservation = await prisma.reservation.findUnique({ where: { id: reservationId } });
    expect(Number(reservation?.totalAmount)).toBe(16000);
  });

  it('rejects extending a non-checked-in reservation (409)', async () => {
    const { reservationId } = await seed({
      status: 'CONFIRMED',
      checkIn: '2041-03-10',
      checkOut: '2041-03-12',
    });
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}/extend`)
      .set('Authorization', `Bearer ${token}`)
      .send({ checkOut: '2041-03-14' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INVALID_STATUS_TRANSITION');
  });

  it('rejects a checkout that is not after the current one (400)', async () => {
    const { reservationId } = await seed({
      status: 'CHECKED_IN',
      checkIn: '2041-04-10',
      checkOut: '2041-04-12',
      withFolio: true,
    });
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}/extend`)
      .set('Authorization', `Bearer ${token}`)
      .send({ checkOut: '2041-04-11' });
    expect(res.status).toBe(400);
  });

  it('rejects extending into nights booked by another reservation (409)', async () => {
    const { reservationId, roomId } = await seed({
      status: 'CHECKED_IN',
      checkIn: '2041-05-10',
      checkOut: '2041-05-12',
      withFolio: true,
    });
    await seed({ status: 'CONFIRMED', checkIn: '2041-05-12', checkOut: '2041-05-16', roomId });

    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}/extend`)
      .set('Authorization', `Bearer ${token}`)
      .send({ checkOut: '2041-05-14' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('DOUBLE_BOOKING');
  });
});
