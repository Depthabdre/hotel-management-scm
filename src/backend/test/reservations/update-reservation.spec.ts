import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `RESU-${suffix}`;
const userEmail = `resu-${suffix}@example.com`;
const guestName = `UPDRES-GUEST-${suffix}`;
const housekeepingToken = signAccessToken({ sub: 999, role: Role.HOUSE_KEEPING });

let roomId: number;
let guestId: number;
let userId: number;
let token: string;
let reservationId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { firstName: 'U', lastName: 'R', email: userEmail, password: 'x', role: Role.FRONT_DESK },
  });
  userId = user.id;
  token = signAccessToken({ sub: user.id, role: user.role });

  const room = await prisma.room.create({
    data: {
      number: roomNumber,
      floor: 1,
      roomTypeId: await roomTypeId('Deluxe'),
      status: 'AVAILABLE',
      active: true,
    },
  });
  roomId = room.id;

  const guest = await prisma.guest.create({
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `UR-${suffix}` },
  });
  guestId = guest.id;

  const reservation = await prisma.reservation.create({
    data: {
      roomId,
      guestId,
      createdById: user.id,
      checkIn: new Date('2027-06-01'),
      checkOut: new Date('2027-06-04'),
      adults: 1,
      source: 'WALK_IN',
      status: 'PENDING',
      totalAmount: '12000',
    },
  });
  reservationId = reservation.id;
});

afterAll(async () => {
  await prisma.reservation.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.guest.deleteMany({ where: { fullName: guestName } });
  await prisma.user.deleteMany({ where: { email: userEmail } });
  await prisma.$disconnect();
});

describe('PATCH /api/v1/reservations/:id', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}`)
      .send({ notes: 'x' });
    expect(res.status).toBe(401);
  });

  it('forbids a non-booking role (403)', async () => {
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}`)
      .set('Authorization', `Bearer ${housekeepingToken}`)
      .send({ notes: 'x' });
    expect(res.status).toBe(403);
  });

  it('returns 404 for a missing reservation', async () => {
    const res = await request(app)
      .patch('/api/v1/reservations/99999999')
      .set('Authorization', `Bearer ${token}`)
      .send({ notes: 'x' });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('RESERVATION_NOT_FOUND');
  });

  it('returns 400 OVER_CAPACITY when the party exceeds capacity', async () => {
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ adults: 2, children: 1 });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('OVER_CAPACITY');
  });

  it('updates notes without repricing (200)', async () => {
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ notes: 'VIP' });
    expect(res.status).toBe(200);
    expect(res.body.data.notes).toBe('VIP');
    expect(Number(res.body.data.totalAmount)).toBe(12000);
  });

  it('reprices when dates change (200)', async () => {
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ checkIn: '2027-06-01', checkOut: '2027-06-06' }); // 5 nights x 4000
    expect(res.status).toBe(200);
    expect(Number(res.body.data.totalAmount)).toBe(20000);
    expect(res.body.data.nights).toBe(5);
  });

  it('rejects a date change that overlaps another booking (409 DOUBLE_BOOKING)', async () => {
    await prisma.reservation.create({
      data: {
        roomId,
        guestId,
        createdById: userId,
        checkIn: new Date('2027-08-01'),
        checkOut: new Date('2027-08-05'),
        adults: 1,
        source: 'WALK_IN',
        status: 'CONFIRMED',
        totalAmount: '16000',
      },
    });
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ checkIn: '2027-08-03', checkOut: '2027-08-07' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('DOUBLE_BOOKING');
  });

  it('rejects modifying a cancelled reservation (409 INVALID_STATUS_TRANSITION)', async () => {
    const cancelled = await prisma.reservation.create({
      data: {
        roomId,
        guestId,
        createdById: userId,
        checkIn: new Date('2027-09-01'),
        checkOut: new Date('2027-09-03'),
        adults: 1,
        source: 'WALK_IN',
        status: 'CANCELLED',
        totalAmount: '8000',
      },
    });
    const res = await request(app)
      .patch(`/api/v1/reservations/${cancelled.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ notes: 'x' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INVALID_STATUS_TRANSITION');
  });
});
