import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const token = signAccessToken({ sub: 1, role: Role.OWNER });
const suffix = Date.now();
const roomNumber = `RESG-${suffix}`;
const guestName = `GETRES-GUEST-${suffix}`;
const userEmail = `getres-${suffix}@example.com`;
let reservationId: number;
let roomId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { firstName: 'G', lastName: 'R', email: userEmail, password: 'x', role: Role.FRONT_DESK },
  });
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
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `GR-${suffix}` },
  });
  const reservation = await prisma.reservation.create({
    data: {
      roomId: room.id,
      guestId: guest.id,
      createdById: user.id,
      checkIn: new Date('2027-05-01'),
      checkOut: new Date('2027-05-04'),
      adults: 2,
      source: 'WALK_IN',
      status: 'CONFIRMED',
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

describe('GET /api/v1/reservations/:id', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get(`/api/v1/reservations/${reservationId}`);
    expect(res.status).toBe(401);
  });

  it('returns 400 INVALID_ID for a non-numeric id', async () => {
    const res = await request(app)
      .get('/api/v1/reservations/abc')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_ID');
  });

  it('returns 404 for a missing reservation', async () => {
    const res = await request(app)
      .get('/api/v1/reservations/99999999')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('RESERVATION_NOT_FOUND');
  });

  it('returns the reservation with embedded room/guest (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations/${reservationId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(reservationId);
    expect(res.body.data.checkIn).toBe('2027-05-01');
    expect(res.body.data.nights).toBe(3);
    expect(res.body.data.room.number).toBe(roomNumber);
    expect(res.body.data.guest.fullName).toBe(guestName);
  });
});
