import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `RES-${suffix}`;
const guestName = `TEST-GUEST-${suffix}`;
const userEmail = `res-user-${suffix}@example.com`;

let roomId: number;
let guestId: number;
let token: string;
const housekeepingToken = signAccessToken({ sub: 999, role: Role.HOUSE_KEEPING });

beforeAll(async () => {
  const user = await prisma.user.create({
    data: {
      firstName: 'Res',
      lastName: 'Clerk',
      email: userEmail,
      password: 'x',
      role: Role.FRONT_DESK,
    },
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
    data: {
      fullName: guestName,
      email: `guest-${suffix}@example.com`,
      phone: '1234567890',
      idType: 'PASSPORT',
      idCode: `TEST-${suffix}`,
    },
  });
  guestId = guest.id;
});

afterAll(async () => {
  await prisma.reservation.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.guest.deleteMany({ where: { fullName: guestName } });
  await prisma.user.deleteMany({ where: { email: userEmail } });
  await prisma.$disconnect();
});

describe('POST /api/v1/reservations', () => {
  const validBody = () => ({
    roomId,
    guestId,
    checkIn: '2026-07-07',
    checkOut: '2026-07-11',
    adults: 2,
  });

  it('requires authentication (401)', async () => {
    const res = await request(app).post('/api/v1/reservations').send(validBody());
    expect(res.status).toBe(401);
  });

  it('forbids a non-booking role (403)', async () => {
    const res = await request(app)
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${housekeepingToken}`)
      .send(validBody());
    expect(res.status).toBe(403);
  });

  it('returns 400 when checkOut is not after checkIn', async () => {
    const res = await request(app)
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ roomId, guestId, checkIn: '2026-07-11', checkOut: '2026-07-07', adults: 1 });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('returns 400 OVER_CAPACITY when the party exceeds max occupancy', async () => {
    const res = await request(app)
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({
        roomId,
        guestId,
        checkIn: '2026-10-01',
        checkOut: '2026-10-03',
        adults: 2,
        children: 1,
      }); // 3 > 2
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('OVER_CAPACITY');
  });

  it('returns 404 ROOM_NOT_FOUND for a missing room', async () => {
    const res = await request(app)
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({
        roomId: 99999999,
        guestId,
        checkIn: '2026-10-01',
        checkOut: '2026-10-03',
        adults: 1,
      });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('ROOM_NOT_FOUND');
  });

  it('returns 404 GUEST_NOT_FOUND for a missing guest', async () => {
    const res = await request(app)
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({
        roomId,
        guestId: 99999999,
        checkIn: '2026-10-01',
        checkOut: '2026-10-03',
        adults: 1,
      });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('GUEST_NOT_FOUND');
  });

  it('creates a walk-in reservation as CONFIRMED (201)', async () => {
    const res = await request(app)
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send(validBody());

    expect(res.status).toBe(201);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.status).toBe('CONFIRMED');
    expect(Number(res.body.data.totalAmount)).toBe(16000); // 4 nights x 4000
  });

  it('creates an online booking as PENDING (201)', async () => {
    const res = await request(app)
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validBody(), checkIn: '2026-07-20', checkOut: '2026-07-24', source: 'ONLINE' });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('PENDING');
  });

  it('rejects an overlapping booking for the same room (409 DOUBLE_BOOKING)', async () => {
    await request(app)
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ roomId, guestId, checkIn: '2026-08-01', checkOut: '2026-08-05', adults: 1 }); // seed (PENDING blocks)

    const res = await request(app)
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ roomId, guestId, checkIn: '2026-08-03', checkOut: '2026-08-07', adults: 1 });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('DOUBLE_BOOKING');
  });

  it('allows a booking that starts on the previous checkout day (201, half-open)', async () => {
    await request(app)
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ roomId, guestId, checkIn: '2026-09-01', checkOut: '2026-09-05', adults: 1 });

    const res = await request(app)
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ roomId, guestId, checkIn: '2026-09-05', checkOut: '2026-09-08', adults: 1 }); // touches, no clash
    expect(res.status).toBe(201);
  });
});
