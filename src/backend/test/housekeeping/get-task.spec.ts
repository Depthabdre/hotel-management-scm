import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `HKG-${suffix}`;
const managerEmail = `hkg-mgr-${suffix}@example.com`;

let roomId: number;
let taskId: number;
let managerId: number;
let managerToken: string;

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

  const room = await prisma.room.create({
    data: {
      number: roomNumber,
      floor: 2,
      roomTypeId: await roomTypeId('Double'),
      status: 'CLEANING',
      active: true,
    },
  });
  roomId = room.id;

  const task = await prisma.houseKeepingTask.create({
    data: {
      roomId,
      taskType: 'CLEANING',
      status: 'PENDING',
      createdById: manager.id,
    },
  });
  taskId = task.id;
});

afterAll(async () => {
  await prisma.houseKeepingTask.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.user.deleteMany({ where: { email: managerEmail } });
  await prisma.$disconnect();
});

describe('GET /api/v1/housekeeping/tasks/:id', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get(`/api/v1/housekeeping/tasks/${taskId}`);
    expect(res.status).toBe(401);
  });

  it('returns the task with room and user relations (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/housekeeping/tasks/${taskId}`)
      .set('Authorization', `Bearer ${managerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(taskId);
    expect(res.body.data.taskType).toBe('CLEANING');
    expect(res.body.data.room.number).toBe(roomNumber);
    expect(res.body.data.createdBy.id).toBe(managerId);
  });

  it('returns 400 for an invalid id', async () => {
    const res = await request(app)
      .get('/api/v1/housekeeping/tasks/abc')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(400);
  });

  it('returns 404 for a missing task', async () => {
    const res = await request(app)
      .get('/api/v1/housekeeping/tasks/99999999')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('TASK_NOT_FOUND');
  });
});
