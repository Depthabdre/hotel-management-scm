import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `HKC-${suffix}`;
const managerEmail = `hkc-mgr-${suffix}@example.com`;

let roomId: number;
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
      status: 'AVAILABLE',
      active: true,
    },
  });
  roomId = room.id;
});

afterAll(async () => {
  await prisma.houseKeepingTask.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.user.deleteMany({ where: { email: managerEmail } });
  await prisma.$disconnect();
});

describe('POST /api/v1/housekeeping/tasks', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).post('/api/v1/housekeeping/tasks').send({ roomId });
    expect(res.status).toBe(401);
  });

  it('returns 400 when roomId is missing', async () => {
    const res = await request(app)
      .post('/api/v1/housekeeping/tasks')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ note: 'no room' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 when the room does not exist', async () => {
    const res = await request(app)
      .post('/api/v1/housekeeping/tasks')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ roomId: 99999999 });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('ROOM_NOT_FOUND');
  });

  it('creates a CLEANING task and leaves the room status alone (201)', async () => {
    const res = await request(app)
      .post('/api/v1/housekeeping/tasks')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ roomId });

    expect(res.status).toBe(201);
    expect(res.body.data.taskType).toBe('CLEANING');
    expect(res.body.data.status).toBe('PENDING');
    expect(res.body.data.createdBy.id).toBe(managerId);

    const room = await prisma.room.findUnique({ where: { id: roomId } });
    expect(room?.status).toBe('AVAILABLE');
  });

  it('creates a MAINTENANCE task and flips the room to MAINTENANCE (201)', async () => {
    const res = await request(app)
      .post('/api/v1/housekeeping/tasks')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ roomId, taskType: 'MAINTENANCE', note: 'AC not cooling' });

    expect(res.status).toBe(201);
    expect(res.body.data.taskType).toBe('MAINTENANCE');
    expect(res.body.data.note).toBe('AC not cooling');

    const room = await prisma.room.findUnique({ where: { id: roomId } });
    expect(room?.status).toBe('MAINTENANCE');
  });
});
