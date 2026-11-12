import { Role, RoomStatus } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const token = signAccessToken({ sub: 1, role: Role.MANAGER });
const numbers = [`RS-M-${suffix}`, `RS-O-${suffix}`];

beforeAll(async () => {
  await prisma.room.create({
    data: {
      number: numbers[0],
      floor: 1,
      roomTypeId: await roomTypeId('Deluxe'),
      status: RoomStatus.MAINTENANCE,
    },
  });
  await prisma.room.create({
    data: {
      number: numbers[1],
      floor: 1,
      roomTypeId: await roomTypeId('Deluxe'),
      status: RoomStatus.OUT_OF_ORDER,
    },
  });
});

afterAll(async () => {
  await prisma.room.deleteMany({ where: { number: { in: numbers } } });
  await prisma.$disconnect();
});

describe('GET /api/v1/rooms/stats', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get('/api/v1/rooms/stats');
    expect(res.status).toBe(401);
  });

  it('returns status counts with a consistent total (200)', async () => {
    const res = await request(app)
      .get('/api/v1/rooms/stats')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const s = res.body.data;
    expect(s.maintenance).toBeGreaterThanOrEqual(1);
    expect(s.outOfOrder).toBeGreaterThanOrEqual(1);
    expect(s.available + s.occupied + s.cleaning + s.maintenance + s.outOfOrder).toBe(s.total);
  });
});
