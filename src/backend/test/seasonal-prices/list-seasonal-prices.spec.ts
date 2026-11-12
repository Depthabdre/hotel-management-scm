import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const token = signAccessToken({ sub: 1, role: Role.OWNER });
const prefix = `LSP-${Date.now()}`;
const names = [`${prefix}-1`, `${prefix}-2`, `${prefix}-3`];

beforeAll(async () => {
  await prisma.seasonalPrice.createMany({
    data: [
      {
        roomTypeId: await roomTypeId('Deluxe'),
        name: names[0],
        startDate: new Date('2026-06-01'),
        endDate: new Date('2026-06-10'),
        rate: 5000,
        active: true,
      },
      {
        roomTypeId: await roomTypeId('Single'),
        name: names[1],
        startDate: new Date('2026-06-01'),
        endDate: new Date('2026-06-10'),
        rate: 2000,
        active: true,
      },
      {
        roomTypeId: await roomTypeId('Deluxe'),
        name: names[2],
        startDate: new Date('2026-07-01'),
        endDate: new Date('2026-07-10'),
        rate: 5500,
        active: false,
      },
    ],
  });
});

afterAll(async () => {
  await prisma.seasonalPrice.deleteMany({ where: { name: { in: names } } });
  await prisma.$disconnect();
});

describe('GET /api/v1/settings/seasonal-prices', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get('/api/v1/settings/seasonal-prices');
    expect(res.status).toBe(401);
  });

  it('returns seasonal prices with pagination meta', async () => {
    const res = await request(app)
      .get('/api/v1/settings/seasonal-prices?limit=100')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 100 });
    const ns = res.body.data.map((s: { name: string }) => s.name);
    expect(ns).toContain(names[0]);
  });

  it('filters by room type', async () => {
    const singleId = await roomTypeId('Single');
    const res = await request(app)
      .get(`/api/v1/settings/seasonal-prices?roomTypeId=${singleId}&limit=100`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.every((s: { roomTypeId: number }) => s.roomTypeId === singleId)).toBe(
      true,
    );
  });

  it('activeOnly=true excludes inactive entries', async () => {
    const res = await request(app)
      .get('/api/v1/settings/seasonal-prices?activeOnly=true&limit=100')
      .set('Authorization', `Bearer ${token}`);
    const ns = res.body.data.map((s: { name: string }) => s.name);
    expect(ns).not.toContain(names[2]);
  });

  it('activeOnly=false includes inactive entries', async () => {
    const res = await request(app)
      .get('/api/v1/settings/seasonal-prices?activeOnly=false&limit=100')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const ns = res.body.data.map((s: { name: string }) => s.name);
    expect(ns).toContain(names[2]); // the inactive seed row must appear
  });
});
