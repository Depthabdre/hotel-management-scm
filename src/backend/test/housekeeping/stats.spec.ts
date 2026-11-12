import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `HKST-${suffix}`;
const managerEmail = `hkst-mgr-${suffix}@example.com`;
const keeperEmail = `hkst-kpr-${suffix}@example.com`;

let roomId: number;
let managerToken: string;
let keeperToken: string;

beforeAll(async () => {
  const manager = await prisma.user.create({
    data: {
      firstName: 'M',
      lastName: 'Gr',
      email: managerEmail,
      password: 'x',
      role: Role.MANAGER,
    },
  });
  managerToken = signAccessToken({ sub: manager.id, role: manager.role });

  const keeper = await prisma.user.create({
    data: {
      firstName: 'K',
      lastName: 'Pr',
      email: keeperEmail,
      password: 'x',
      role: Role.HOUSE_KEEPING,
    },
  });
  keeperToken = signAccessToken({ sub: keeper.id, role: keeper.role });

  const room = await prisma.room.create({
    data: {
      number: roomNumber,
      floor: 1,
      roomTypeId: await roomTypeId('Deluxe'),
      status: 'CLEANING',
      active: true,
    },
  });
  roomId = room.id;

  await prisma.houseKeepingTask.createMany({
    data: [
      { roomId, taskType: 'CLEANING', status: 'PENDING', createdById: manager.id },
      { roomId, taskType: 'CLEANING', status: 'PENDING', createdById: manager.id },
      { roomId, taskType: 'MAINTENANCE', status: 'PENDING', createdById: manager.id },
      {
        roomId,
        taskType: 'CLEANING',
        status: 'DONE',
        createdById: manager.id,
        completedAt: new Date(),
      },
    ],
  });
});

afterAll(async () => {
  await prisma.houseKeepingTask.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.user.deleteMany({ where: { email: { in: [managerEmail, keeperEmail] } } });
  await prisma.$disconnect();
});

describe('GET /api/v1/housekeeping/stats', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get('/api/v1/housekeeping/stats');
    expect(res.status).toBe(401);
  });

  it('returns global counts with self-consistent totals', async () => {
    const res = await request(app)
      .get('/api/v1/housekeeping/stats')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(res.status).toBe(200);
    const s = res.body.data;
    expect(s).not.toHaveProperty('inProgress');
    expect(s.total).toBeGreaterThanOrEqual(4);
    expect(s.pending + s.done).toBe(s.total);
    expect(s.cleaning + s.maintenance).toBe(s.total);
  });

  it('housekeeper and manager see the same shared counts', async () => {
    const [keeperRes, managerRes] = await Promise.all([
      request(app).get('/api/v1/housekeeping/stats').set('Authorization', `Bearer ${keeperToken}`),
      request(app).get('/api/v1/housekeeping/stats').set('Authorization', `Bearer ${managerToken}`),
    ]);

    expect(keeperRes.status).toBe(200);
    expect(keeperRes.body.data).toEqual(managerRes.body.data);
  });
});
