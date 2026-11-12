import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const token = signAccessToken({ sub: 1, role: Role.OWNER });
const prefix = `LST-${Date.now()}`;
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
        floor: 2,
        roomTypeId: await roomTypeId('Single'),
        status: 'OCCUPIED',
        active: true,
      },
      {
        number: `${prefix}-3`,
        floor: 1,
        roomTypeId: await roomTypeId('Deluxe'),
        status: 'AVAILABLE',
        active: false,
      },
    ],
  });
  created.push(`${prefix}-1`, `${prefix}-2`, `${prefix}-3`);
}, 30000);

afterAll(async () => {
  await prisma.room.deleteMany({ where: { number: { in: created } } });
  await prisma.$disconnect();
});

describe('GET /api/v1/rooms', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get('/api/v1/rooms');
    expect(res.status).toBe(401);
  });

  it('returns active rooms with pagination meta (inactive hidden by default)', async () => {
    const res = await request(app)
      .get('/api/v1/rooms?limit=100')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 100 });
    const nums = res.body.data.map((r: { number: string }) => r.number);
    expect(nums).toContain(`${prefix}-1`);
    expect(nums).not.toContain(`${prefix}-3`);
  });

  it('filters by room type', async () => {
    const singleId = await roomTypeId('Single');
    const res = await request(app)
      .get(`/api/v1/rooms?roomTypeId=${singleId}&limit=100`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.every((r: { type: { id: number } }) => r.type.id === singleId)).toBe(true);
  });

  it('filters by floor', async () => {
    const res = await request(app)
      .get(`/api/v1/rooms?floor=2&limit=100`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.every((r: { floor: number }) => r.floor === 2)).toBe(true);
  });

  it('includes inactive when includeInactive=true', async () => {
    const res = await request(app)
      .get('/api/v1/rooms?includeInactive=true&limit=100')
      .set('Authorization', `Bearer ${token}`);
    const nums = res.body.data.map((r: { number: string }) => r.number);
    expect(nums).toContain(`${prefix}-3`);
  });

  it('includeInactive=false excludes inactive rooms (regression for boolean coercion)', async () => {
    const res = await request(app)
      .get('/api/v1/rooms?includeInactive=false&limit=100')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const nums = res.body.data.map((r: { number: string }) => r.number);
    expect(nums).not.toContain(`${prefix}-3`); // inactive must NOT appear
  });

  it('search matches room number (case-insensitive)', async () => {
    const res = await request(app)
      .get(`/api/v1/rooms?search=${prefix.toLowerCase()}-2&limit=100`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const nums = res.body.data.map((r: { number: string }) => r.number);
    expect(nums).toEqual([`${prefix}-2`]);
  });

  it('search matches the room type name', async () => {
    const res = await request(app)
      .get('/api/v1/rooms?search=Single&limit=100')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.every((r: { type: { name: string } }) => r.type.name === 'Single')).toBe(
      true,
    );
  });
});
