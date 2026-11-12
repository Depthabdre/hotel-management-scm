import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `HKS-${suffix}`;
const managerEmail = `hks-mgr-${suffix}@example.com`;
const keeperEmail = `hks-kpr-${suffix}@example.com`;
const deskEmail = `hks-fd-${suffix}@example.com`;

let roomId: number;
let keeperToken: string;
let deskToken: string;
let managerToken: string;
let pendingTaskId: number;
let doneTaskId: number;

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

  const desk = await prisma.user.create({
    data: {
      firstName: 'F',
      lastName: 'Dk',
      email: deskEmail,
      password: 'x',
      role: Role.FRONT_DESK,
    },
  });
  deskToken = signAccessToken({ sub: desk.id, role: desk.role });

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

  const pending = await prisma.houseKeepingTask.create({
    data: { roomId, taskType: 'CLEANING', status: 'PENDING', createdById: manager.id },
  });
  pendingTaskId = pending.id;

  const done = await prisma.houseKeepingTask.create({
    data: {
      roomId,
      taskType: 'CLEANING',
      status: 'DONE',
      createdById: manager.id,
      completedAt: new Date(),
    },
  });
  doneTaskId = done.id;
});

afterAll(async () => {
  await prisma.houseKeepingTask.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.user.deleteMany({
    where: { email: { in: [managerEmail, keeperEmail, deskEmail] } },
  });
  await prisma.$disconnect();
});

describe('PATCH /api/v1/housekeeping/tasks/:id/status', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app)
      .patch(`/api/v1/housekeeping/tasks/${pendingTaskId}/status`)
      .send({ status: 'DONE' });
    expect(res.status).toBe(401);
  });

  it('forbids front desk (403)', async () => {
    const res = await request(app)
      .patch(`/api/v1/housekeeping/tasks/${pendingTaskId}/status`)
      .set('Authorization', `Bearer ${deskToken}`)
      .send({ status: 'DONE' });
    expect(res.status).toBe(403);
  });

  it('rejects a status value outside the enum (400)', async () => {
    const res = await request(app)
      .patch(`/api/v1/housekeeping/tasks/${pendingTaskId}/status`)
      .set('Authorization', `Bearer ${keeperToken}`)
      .send({ status: 'IN_PROGRESS' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('rejects changing a DONE task (409)', async () => {
    const res = await request(app)
      .patch(`/api/v1/housekeeping/tasks/${doneTaskId}/status`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: 'PENDING' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INVALID_STATUS_TRANSITION');
  });

  it('marks DONE, stamps completedAt, and frees the room (200)', async () => {
    const res = await request(app)
      .patch(`/api/v1/housekeeping/tasks/${pendingTaskId}/status`)
      .set('Authorization', `Bearer ${keeperToken}`)
      .send({ status: 'DONE' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('DONE');
    expect(res.body.data.completedAt).toBeTruthy();

    const room = await prisma.room.findUnique({ where: { id: roomId } });
    expect(room?.status).toBe('AVAILABLE');
  });
});
