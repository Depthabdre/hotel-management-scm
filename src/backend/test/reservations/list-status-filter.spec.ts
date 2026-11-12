import { Role } from '@prisma/client';
import request from 'supertest';
import app from '../../src/app';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';

const suffix = Date.now();
const token = signAccessToken({ sub: 111111, role: Role.MANAGER });
const actorEmail = `status-filter-${suffix}@example.com`;

let actorId: number;
let guestId: number;
let roomId: number;

beforeAll(async () => {
  const actor = await prisma.user.create({
    data: { firstName: 'S', lastName: 'F', email: actorEmail, password: 'x', role: Role.MANAGER },
  });
  actorId = actor.id;
  const room = await prisma.room.create({
    data: {
      number: `SF-${suffix}`,
      floor: 1,
      roomTypeId: await roomTypeId('Deluxe'),
      status: 'AVAILABLE',
      active: true,
    },
  });
  roomId = room.id;
  const guest = await prisma.guest.create({
    data: { fullName: `SF Guest ${suffix}`, phone: `0913${suffix.toString().slice(-6)}` },
  });
  guestId = guest.id;

  const statuses = ['CONFIRMED', 'CHECKED_IN', 'PENDING', 'CANCELLED'] as const;
  await Promise.all(
    statuses.map((status, i) =>
      prisma.reservation.create({
        data: {
          roomId,
          guestId,
          createdById: actorId,
          checkIn: new Date(`2040-0${i + 1}-01`),
          checkOut: new Date(`2040-0${i + 1}-03`),
          totalAmount: '8000',
          status,
        },
      }),
    ),
  );
});

afterAll(async () => {
  await prisma.reservation.deleteMany({ where: { guestId } });
  await prisma.guest.deleteMany({ where: { id: guestId } });
  await prisma.room.deleteMany({ where: { id: roomId } });
  await prisma.user.deleteMany({ where: { id: actorId } });
  await prisma.$disconnect();
});

const statusesOf = (body: { data: { status: string }[] }) => body.data.map((r) => r.status).sort();

describe('GET /api/v1/reservations status filter', () => {
  it('returns multiple statuses with repeated params', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?guestId=${guestId}&status=CONFIRMED&status=CHECKED_IN`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(2);
    expect(statusesOf(res.body)).toEqual(['CHECKED_IN', 'CONFIRMED']);
  });

  it('accepts a comma-separated list too', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?guestId=${guestId}&status=CONFIRMED,CHECKED_IN`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(statusesOf(res.body)).toEqual(['CHECKED_IN', 'CONFIRMED']);
  });

  it('still works with a single status (backward compatible)', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?guestId=${guestId}&status=CONFIRMED`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(1);
    expect(statusesOf(res.body)).toEqual(['CONFIRMED']);
  });

  it('paginates a multi-status result', async () => {
    const res = await request(app)
      .get(
        `/api/v1/reservations?guestId=${guestId}&status=CONFIRMED&status=CHECKED_IN&limit=1&page=1`,
      )
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 1, total: 2 });
  });

  it('rejects an invalid status (400)', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?guestId=${guestId}&status=NOPE`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });
});
