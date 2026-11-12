import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const ownerToken = signAccessToken({ sub: 1, role: Role.OWNER });
const frontDeskToken = signAccessToken({ sub: 2, role: Role.FRONT_DESK });
const name = `XMAS-${Date.now()}`;
const createdNames: string[] = [name];
let deluxeId: number;
const body = () => ({
  roomTypeId: deluxeId,
  name,
  startDate: '2026-12-20',
  endDate: '2027-01-05',
  rate: 6000,
});

beforeAll(async () => {
  deluxeId = await roomTypeId('Deluxe');
});

afterAll(async () => {
  await prisma.seasonalPrice.deleteMany({ where: { name: { in: createdNames } } });
  await prisma.$disconnect();
});

describe('POST /api/v1/settings/seasonal-prices', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).post('/api/v1/settings/seasonal-prices').send(body());
    expect(res.status).toBe(401);
  });

  it('forbids a non-manage role (403)', async () => {
    const res = await request(app)
      .post('/api/v1/settings/seasonal-prices')
      .set('Authorization', `Bearer ${frontDeskToken}`)
      .send(body());
    expect(res.status).toBe(403);
  });

  it('rejects endDate <= startDate (400)', async () => {
    const res = await request(app)
      .post('/api/v1/settings/seasonal-prices')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ ...body(), startDate: '2027-01-05', endDate: '2026-12-20' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('creates a seasonal price (201)', async () => {
    const res = await request(app)
      .post('/api/v1/settings/seasonal-prices')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send(body());
    expect(res.status).toBe(201);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.roomTypeId).toBe(deluxeId);
    expect(Number(res.body.data.rate)).toBe(6000);
    expect(res.body.data.endDate).toBe('2027-01-05');
    expect(res.body.data.startDate).toBe('2026-12-20');
  });

  it('rejects an overlapping range for the same type (409)', async () => {
    const overlapName = `${name}-OV`;
    createdNames.push(overlapName);
    const res = await request(app)
      .post('/api/v1/settings/seasonal-prices')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ ...body(), name: overlapName, startDate: '2026-12-25', endDate: '2027-01-02' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('SEASONAL_OVERLAP');
  });

  it('creates an "All room types" price when type is omitted (201)', async () => {
    const allName = `${name}-ALL`;
    createdNames.push(allName);
    const res = await request(app)
      .post('/api/v1/settings/seasonal-prices')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: allName, startDate: '2027-02-01', endDate: '2027-02-10', rate: 5000 });
    expect(res.status).toBe(201);
    expect(res.body.data.roomTypeId).toBeNull();
  });

  it('rejects a typed price overlapping an existing "All" range (409)', async () => {
    const clashName = `${name}-ALL-CLASH`;
    createdNames.push(clashName);
    const res = await request(app)
      .post('/api/v1/settings/seasonal-prices')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        roomTypeId: await roomTypeId('Single'),
        name: clashName,
        startDate: '2027-02-05',
        endDate: '2027-02-08',
        rate: 4000,
      });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('SEASONAL_OVERLAP');
  });
});
