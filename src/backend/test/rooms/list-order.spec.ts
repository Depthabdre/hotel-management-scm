import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { roomTypeId } from '../helpers/room-type';

const suffix = Date.now();
const tag = `LO${suffix}`.slice(0, 10);
const token = signAccessToken({ sub: 999123, role: Role.MANAGER });

const roomIds: number[] = [];
const priceIds: number[] = [];

beforeAll(async () => {
  // Created oldest first, so the newest must come back first.
  for (const n of ['A', 'B', 'C']) {
    const room = await prisma.room.create({
      data: {
        number: `${tag}-${n}`,
        floor: 1,
        roomTypeId: await roomTypeId('Single'),
        status: 'AVAILABLE',
        active: true,
      },
    });
    roomIds.push(room.id);
  }

  for (const [i, n] of ['A', 'B', 'C'].entries()) {
    const price = await prisma.seasonalPrice.create({
      data: {
        name: `${tag}-${n}`,
        // Deliberately descending start dates, so a startDate sort would invert the result.
        startDate: new Date(`203${5 - i}-01-01`),
        endDate: new Date(`203${5 - i}-01-10`),
        rate: 1000,
        active: true,
      },
    });
    priceIds.push(price.id);
  }
});

afterAll(async () => {
  await prisma.room.deleteMany({ where: { id: { in: roomIds } } });
  await prisma.seasonalPrice.deleteMany({ where: { id: { in: priceIds } } });
  await prisma.$disconnect();
});

describe('list ordering puts the newest first', () => {
  it('orders rooms by creation, newest first', async () => {
    const res = await request(app)
      .get(`/api/v1/rooms?search=${tag}&limit=10`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const ours = res.body.data.filter((r: { number: string }) => r.number.startsWith(tag));
    expect(ours.map((r: { number: string }) => r.number)).toEqual([
      `${tag}-C`,
      `${tag}-B`,
      `${tag}-A`,
    ]);
  });

  it('orders seasonal prices by creation, not by start date', async () => {
    const res = await request(app)
      .get('/api/v1/settings/seasonal-prices?limit=100')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const ours = res.body.data
      .filter((p: { name: string }) => p.name.startsWith(tag))
      .map((p: { name: string }) => p.name);

    expect(ours).toEqual([`${tag}-C`, `${tag}-B`, `${tag}-A`]);
  });
});
