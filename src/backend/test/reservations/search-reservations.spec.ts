import { Role } from '@prisma/client';
import request from 'supertest';
import app from '../../src/app';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';

const suffix = Date.now();
const roomNumber = `SR-${suffix}`;
const guestName = `Zebediah Searchtest ${suffix}`;
const actorEmail = `search-actor-${suffix}@example.com`;
const token = signAccessToken({ sub: 999000, role: Role.FRONT_DESK });

let roomId: number;
let guestId: number;
let actorId: number;
let reservationId: number;

beforeAll(async () => {
  const actor = await prisma.user.create({
    data: {
      firstName: 'S',
      lastName: 'A',
      email: actorEmail,
      password: 'x',
      role: Role.FRONT_DESK,
    },
  });
  actorId = actor.id;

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
    data: { fullName: guestName, phone: `0911${suffix.toString().slice(-6)}` },
  });
  guestId = guest.id;

  const reservation = await prisma.reservation.create({
    data: {
      checkIn: new Date('2035-01-10'),
      checkOut: new Date('2035-01-12'),
      roomId,
      guestId,
      createdById: actorId,
      totalAmount: 8000,
    },
  });
  reservationId = reservation.id;
});

afterAll(async () => {
  await prisma.reservation.deleteMany({ where: { id: reservationId } });
  await prisma.guest.deleteMany({ where: { id: guestId } });
  await prisma.room.deleteMany({ where: { id: roomId } });
  await prisma.user.deleteMany({ where: { id: actorId } });
  await prisma.$disconnect();
});

const ids = (body: { data: { id: number }[] }) => body.data.map((r) => r.id);

describe('GET /api/v1/reservations?search=', () => {
  it('finds a reservation by guest name', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?search=${encodeURIComponent(guestName)}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(ids(res.body)).toContain(reservationId);
  });

  it('finds a reservation by room number', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?search=${roomNumber}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(ids(res.body)).toContain(reservationId);
  });

  it('is case-insensitive', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?search=${roomNumber.toLowerCase()}`)
      .set('Authorization', `Bearer ${token}`);
    expect(ids(res.body)).toContain(reservationId);
  });

  it('returns no match for an unrelated term', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?search=nonexistent-${suffix}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(ids(res.body)).not.toContain(reservationId);
  });
});
