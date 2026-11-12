import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const token = signAccessToken({ sub: 1, role: Role.OWNER });
const suffix = Date.now();
const roomNumber = `PRICE-${suffix}`;
const seasonName = `PRICE-SEASON-${suffix}`;
let roomId: number;

beforeAll(async () => {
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
  await prisma.seasonalPrice.create({
    data: {
      roomTypeId: await roomTypeId('Deluxe'),
      name: seasonName,
      startDate: new Date('2026-12-24'),
      endDate: new Date('2026-12-31'),
      rate: 6000,
      active: true,
    },
  });
});

afterAll(async () => {
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.seasonalPrice.deleteMany({ where: { name: seasonName } });
  await prisma.$disconnect();
});

describe('GET /api/v1/rooms/:id/price', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get(
      `/api/v1/rooms/${roomId}/price?from=2026-12-22&to=2026-12-26`,
    );
    expect(res.status).toBe(401);
  });

  it('returns 404 for a missing room', async () => {
    const res = await request(app)
      .get('/api/v1/rooms/99999999/price?from=2026-12-22&to=2026-12-26')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('ROOM_NOT_FOUND');
  });

  it('rejects to <= from (400)', async () => {
    const res = await request(app)
      .get(`/api/v1/rooms/${roomId}/price?from=2026-12-26&to=2026-12-22`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  it('computes a half-open per-night breakdown with base + seasonal rates', async () => {
    const res = await request(app)
      .get(`/api/v1/rooms/${roomId}/price?from=2026-12-22&to=2026-12-26`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.nights).toBe(4); // 22,23,24,25 - checkout 26 not charged
    expect(Number(res.body.data.total)).toBe(20000); // 4000+4000+6000+6000
    expect(res.body.data.breakdown).toHaveLength(4);
    expect(res.body.data.breakdown[0]).toMatchObject({ date: '2026-12-22', source: 'base' });
    const seasonalNight = res.body.data.breakdown.find(
      (b: { date: string }) => b.date === '2026-12-24',
    );
    expect(seasonalNight.source).toBe('seasonal');
    expect(Number(seasonalNight.rate)).toBe(6000);
  });

  it('rejects an unbounded stay length exceeding 365 nights (400)', async () => {
    const res = await request(app)
      .get(`/api/v1/rooms/${roomId}/price?from=2026-01-01&to=2027-01-05`) // 369 nights
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(res.body.message).toContain('Stay length cannot exceed 365 nights');
  });
});
