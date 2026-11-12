import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const ownerToken = signAccessToken({ sub: 1, role: Role.OWNER });
const frontDeskToken = signAccessToken({ sub: 2, role: Role.FRONT_DESK });
const prefix = `USP-${Date.now()}`;
const names = [`${prefix}-A`, `${prefix}-B`];
let targetId: number;

beforeAll(async () => {
  const a = await prisma.seasonalPrice.create({
    data: {
      roomTypeId: await roomTypeId('Deluxe'),
      name: names[0],
      startDate: new Date('2026-06-01'),
      endDate: new Date('2026-06-10'),
      rate: 5000,
      active: true,
    },
  });
  targetId = a.id;
  await prisma.seasonalPrice.create({
    data: {
      roomTypeId: await roomTypeId('Deluxe'),
      name: names[1],
      startDate: new Date('2026-08-01'),
      endDate: new Date('2026-08-10'),
      rate: 5500,
      active: true,
    },
  });
});

afterAll(async () => {
  await prisma.seasonalPrice.deleteMany({ where: { name: { in: names } } });
  await prisma.$disconnect();
});

describe('PATCH /api/v1/settings/seasonal-prices/:id', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app)
      .patch(`/api/v1/settings/seasonal-prices/${targetId}`)
      .send({ rate: 7000 });
    expect(res.status).toBe(401);
  });

  it('forbids a non-manage role (403)', async () => {
    const res = await request(app)
      .patch(`/api/v1/settings/seasonal-prices/${targetId}`)
      .set('Authorization', `Bearer ${frontDeskToken}`)
      .send({ rate: 7000 });
    expect(res.status).toBe(403);
  });

  it('returns 404 for a missing seasonal price', async () => {
    const res = await request(app)
      .patch('/api/v1/settings/seasonal-prices/99999999')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ rate: 7000 });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('SEASONAL_PRICE_NOT_FOUND');
  });

  it('returns 400 for invalid data', async () => {
    const res = await request(app)
      .patch(`/api/v1/settings/seasonal-prices/${targetId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ rate: -1 });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('updates the rate (200)', async () => {
    const res = await request(app)
      .patch(`/api/v1/settings/seasonal-prices/${targetId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ rate: 7000 });
    expect(res.status).toBe(200);
    expect(Number(res.body.data.rate)).toBe(7000);
  });

  it('rejects a date change overlapping another entry of the same type (409)', async () => {
    const res = await request(app)
      .patch(`/api/v1/settings/seasonal-prices/${targetId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ startDate: '2026-08-05', endDate: '2026-08-15' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('SEASONAL_OVERLAP');
  });
});
