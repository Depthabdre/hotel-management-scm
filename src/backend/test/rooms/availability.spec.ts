import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const token = signAccessToken({ sub: 1, role: Role.OWNER });
const prefix = `AVL-${Date.now()}`;
const userEmail = `avl-${Date.now()}@example.com`;
const guestName = `AVL-GUEST-${Date.now()}`;
const created: string[] = [];

beforeAll(async () => {
  await prisma.room.createMany({
    data: [
      {
        number: `${prefix}-1`,
        floor: 1,
        roomTypeId: await roomTypeId('Deluxe'),
        status: 'AVAILABLE',
        active: true,
      },
      {
        number: `${prefix}-2`,
        floor: 1,
        roomTypeId: await roomTypeId('Single'),
        status: 'OCCUPIED',
        active: true,
      },
      {
        number: `${prefix}-3`,
        floor: 1,
        roomTypeId: await roomTypeId('Double'),
        status: 'AVAILABLE',
        active: false,
      },
    ],
  });
  created.push(`${prefix}-1`, `${prefix}-2`, `${prefix}-3`);

  const roomOne = await prisma.room.findUniqueOrThrow({ where: { number: `${prefix}-1` } });
  const user = await prisma.user.create({
    data: { firstName: 'A', lastName: 'V', email: userEmail, password: 'x', role: Role.FRONT_DESK },
  });
  const guest = await prisma.guest.create({ data: { fullName: guestName, phone: '123' } });

  // Room -1 is booked Aug 10–14 (blocking)
  await prisma.reservation.create({
    data: {
      roomId: roomOne.id,
      guestId: guest.id,
      createdById: user.id,
      checkIn: new Date('2026-08-10'),
      checkOut: new Date('2026-08-14'),
      adults: 1,
      source: 'WALK_IN',
      status: 'CONFIRMED',
      totalAmount: '16000',
    },
  });
});

afterAll(async () => {
  await prisma.reservation.deleteMany({ where: { room: { number: { in: created } } } });
  await prisma.room.deleteMany({ where: { number: { in: created } } });
  await prisma.guest.deleteMany({ where: { fullName: guestName } });
  await prisma.user.deleteMany({ where: { email: userEmail } });
  await prisma.$disconnect();
});

describe('GET /api/v1/rooms/availability', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get('/api/v1/rooms/availability');
    expect(res.status).toBe(401);
  });

  it('with no dates, returns only active + AVAILABLE rooms', async () => {
    const res = await request(app)
      .get('/api/v1/rooms/availability?limit=100')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const nums = res.body.data.map((r: { number: string }) => r.number);
    expect(nums).toContain(`${prefix}-1`);
    expect(nums).not.toContain(`${prefix}-2`); // OCCUPIED now
    expect(nums).not.toContain(`${prefix}-3`); // inactive
  });

  it('excludes a room booked during the requested range', async () => {
    const res = await request(app)
      .get('/api/v1/rooms/availability?from=2026-08-10&to=2026-08-14&limit=100')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const nums = res.body.data.map((r: { number: string }) => r.number);
    expect(nums).not.toContain(`${prefix}-1`); // booked in this range
    expect(nums).not.toContain(`${prefix}-3`); // inactive
  });

  it('includes a room OCCUPIED now but free for a future range (status ignored for ranges)', async () => {
    const res = await request(app)
      .get('/api/v1/rooms/availability?from=2026-08-10&to=2026-08-14&limit=100')
      .set('Authorization', `Bearer ${token}`);
    const nums = res.body.data.map((r: { number: string }) => r.number);
    expect(nums).toContain(`${prefix}-2`); // OCCUPIED today, no future booking → available
  });

  it('includes a booked room for a non-overlapping range', async () => {
    const res = await request(app)
      .get('/api/v1/rooms/availability?from=2026-08-20&to=2026-08-22&limit=100')
      .set('Authorization', `Bearer ${token}`);
    const nums = res.body.data.map((r: { number: string }) => r.number);
    expect(nums).toContain(`${prefix}-1`);
  });

  it('treats the checkout day as free (half-open range)', async () => {
    const res = await request(app)
      .get('/api/v1/rooms/availability?from=2026-08-14&to=2026-08-16&limit=100')
      .set('Authorization', `Bearer ${token}`);
    const nums = res.body.data.map((r: { number: string }) => r.number);
    expect(nums).toContain(`${prefix}-1`); // booking ends 08-14; [14,16) doesn't overlap
  });

  it('filters by room type', async () => {
    const res = await request(app)
      .get(`/api/v1/rooms/availability?roomTypeId=${await roomTypeId('Deluxe')}&limit=100`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const names = res.body.data.map((r: { type: { name: string } }) => r.type.name);
    expect(names.every((n: string) => n === 'Deluxe')).toBe(true);
    const nums = res.body.data.map((r: { number: string }) => r.number);
    expect(nums).toContain(`${prefix}-1`); // DELUXE and available
  });

  it('paginates: caps the page to limit and returns meta', async () => {
    const res = await request(app)
      .get('/api/v1/rooms/availability?limit=2')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(2);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 2 });
    expect(typeof res.body.meta.total).toBe('number');
  });

  it('rejects to <= from (400)', async () => {
    const res = await request(app)
      .get('/api/v1/rooms/availability?from=2026-08-05&to=2026-08-01')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  it('rejects only one of from/to (400)', async () => {
    const res = await request(app)
      .get('/api/v1/rooms/availability?from=2026-08-01')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });
});
