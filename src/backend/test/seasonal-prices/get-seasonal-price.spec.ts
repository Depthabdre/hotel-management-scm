import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const token = signAccessToken({ sub: 1, role: Role.OWNER });
const name = `GSP-${Date.now()}`;
let id: number;

beforeAll(async () => {
  const sp = await prisma.seasonalPrice.create({
    data: {
      roomTypeId: await roomTypeId('Deluxe'),
      name,
      startDate: new Date('2026-06-01'),
      endDate: new Date('2026-06-10'),
      rate: 5000,
      active: true,
    },
  });
  id = sp.id;
});

afterAll(async () => {
  await prisma.seasonalPrice.deleteMany({ where: { name } });
  await prisma.$disconnect();
});

describe('GET /api/v1/settings/seasonal-prices/:id', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get(`/api/v1/settings/seasonal-prices/${id}`);
    expect(res.status).toBe(401);
  });

  it('returns the seasonal price (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/settings/seasonal-prices/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(id);
    expect(res.body.data.name).toBe(name);
  });

  it('returns 400 INVALID_ID for a non-numeric id', async () => {
    const res = await request(app)
      .get('/api/v1/settings/seasonal-prices/abc')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_ID');
  });

  it('returns 404 for a missing seasonal price', async () => {
    const res = await request(app)
      .get('/api/v1/settings/seasonal-prices/99999999')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('SEASONAL_PRICE_NOT_FOUND');
  });
});
