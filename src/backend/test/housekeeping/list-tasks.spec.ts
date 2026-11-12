import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `HK-${suffix}`;
const managerEmail = `hk-mgr-${suffix}@example.com`;
const keeperEmail = `hk-kpr-${suffix}@example.com`;

let roomId: number;
let managerId: number;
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
  managerId = manager.id;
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
      floor: 3,
      roomTypeId: await roomTypeId('Deluxe'),
      status: 'CLEANING',
      active: true,
    },
  });
  roomId = room.id;

  await prisma.houseKeepingTask.createMany({
    data: [
      { roomId, taskType: 'CLEANING', status: 'PENDING', createdById: manager.id },
      {
        roomId,
        taskType: 'MAINTENANCE',
        status: 'PENDING',
        createdById: manager.id,
        note: 'AC not cooling',
      },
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

describe('GET /api/v1/housekeeping/tasks', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get('/api/v1/housekeeping/tasks');
    expect(res.status).toBe(401);
  });

  it('lists tasks with room and user relations (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/housekeeping/tasks?roomId=${roomId}`)
      .set('Authorization', `Bearer ${managerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.meta.total).toBe(3);
    expect(res.body.data[0].room.number).toBe(roomNumber);
  });

  it('never leaks user credentials in embedded relations', async () => {
    const res = await request(app)
      .get(`/api/v1/housekeeping/tasks?roomId=${roomId}`)
      .set('Authorization', `Bearer ${managerToken}`);

    expect(res.body.data[0].createdBy).toEqual({
      id: managerId,
      role: 'MANAGER',
      firstName: 'M',
      lastName: 'Gr',
    });
  });

  it('filters by status', async () => {
    const res = await request(app)
      .get(`/api/v1/housekeeping/tasks?roomId=${roomId}&status=DONE`)
      .set('Authorization', `Bearer ${managerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].status).toBe('DONE');
  });

  it('a housekeeper sees all tasks on the shared board', async () => {
    const res = await request(app)
      .get(`/api/v1/housekeeping/tasks?roomId=${roomId}`)
      .set('Authorization', `Bearer ${keeperToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
  });
});
