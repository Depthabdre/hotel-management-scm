import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `RESS-${suffix}`;
const userEmail = `ress-${suffix}@example.com`;
const guestName = `STAT-GUEST-${suffix}`;
const housekeepingToken = signAccessToken({ sub: 999, role: Role.HOUSE_KEEPING });

let roomId: number;
let token: string;
let reservationId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { firstName: 'S', lastName: 'R', email: userEmail, password: 'x', role: Role.FRONT_DESK },
  });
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
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `ST-${suffix}` },
  });
  const reservation = await prisma.reservation.create({
    data: {
      roomId,
      guestId: guest.id,
      createdById: user.id,
      checkIn: new Date('2027-06-01'),
      checkOut: new Date('2027-06-04'),
      adults: 1,
      source: 'WALK_IN',
      status: 'PENDING',
      totalAmount: '12000',
      notes: 'original',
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

describe('PATCH /api/v1/reservations/:id/status', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}/status`)
      .send({ status: 'CONFIRMED' });
    expect(res.status).toBe(401);
  });

  it('forbids a non-booking role (403)', async () => {
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}/status`)
      .set('Authorization', `Bearer ${housekeepingToken}`)
      .send({ status: 'CONFIRMED' });
    expect(res.status).toBe(403);
  });

  it('returns 404 for a missing reservation', async () => {
    const res = await request(app)
      .patch('/api/v1/reservations/99999999/status')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'CONFIRMED' });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('RESERVATION_NOT_FOUND');
  });

  it('confirms a pending reservation (200)', async () => {
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'CONFIRMED' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('CONFIRMED');
  });

  it('rejects an invalid transition CONFIRMED -> PENDING (409)', async () => {
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'PENDING' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INVALID_STATUS_TRANSITION');
  });

  it('cancels with a note appended (200)', async () => {
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'CANCELLED', note: 'guest called' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('CANCELLED');
    expect(res.body.data.notes).toContain('guest called');
  });

  it('rejects changing a terminal (cancelled) reservation (409)', async () => {
    const res = await request(app)
      .patch(`/api/v1/reservations/${reservationId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'CONFIRMED' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INVALID_STATUS_TRANSITION');
  });
});
