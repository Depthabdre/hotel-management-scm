import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const ownerToken = signAccessToken({ sub: 1, role: Role.OWNER });
const frontDeskToken = signAccessToken({ sub: 2, role: Role.FRONT_DESK });
const prefix = `UPD-${Date.now()}`;
const created: string[] = [];
let roomId: number;
let otherNumber: string;

beforeAll(async () => {
  const a = `${prefix}-A`;
  otherNumber = `${prefix}-B`;
  created.push(a, otherNumber);
  const room = await prisma.room.create({
    data: { number: a, floor: 1, roomTypeId: await roomTypeId('Deluxe') },
  });
  roomId = room.id;
  await prisma.room.create({
    data: { number: otherNumber, floor: 1, roomTypeId: await roomTypeId('Single') },
  });
});

afterAll(async () => {
  await prisma.room.deleteMany({ where: { number: { in: created } } });
  await prisma.$disconnect();
});

describe('PATCH /api/v1/rooms/:id', () => {
  it('updates a room (200)', async () => {
    const res = await request(app)
      .patch(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ floor: 5 });
    expect(res.status).toBe(200);
    expect(res.body.data.floor).toBe(5);
    expect(res.body.data.floor).toBe(5);
  });

  it('returns 404 for a missing room', async () => {
    const res = await request(app)
      .patch('/api/v1/rooms/99999999')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ floor: 2 });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('ROOM_NOT_FOUND');
  });

  it('returns 400 for invalid data', async () => {
    const res = await request(app)
      .patch(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ floor: 'not-a-number' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('returns 400 INVALID_ID for a non-numeric id', async () => {
    const res = await request(app)
      .patch('/api/v1/rooms/abc')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ floor: 3 });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_ID');
  });

  it('returns 409 when renaming to an existing number', async () => {
    const res = await request(app)
      .patch(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ number: otherNumber });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ALREADY_EXISTS');
  });

  it('forbids a non-manage role (403)', async () => {
    const res = await request(app)
      .patch(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${frontDeskToken}`)
      .send({ floor: 3 });
    expect(res.status).toBe(403);
  });

  it('requires authentication (401)', async () => {
    const res = await request(app).patch(`/api/v1/rooms/${roomId}`).send({ floor: 3 });
    expect(res.status).toBe(401);
  });

  it('lets a manager set the room status', async () => {
    const res = await request(app)
      .patch(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'MAINTENANCE' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('MAINTENANCE');
  });

  it('rejects an invalid status (400)', async () => {
    const res = await request(app)
      .patch(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'NOPE' });
    expect(res.status).toBe(400);
  });

  it('forbids front desk from updating a room (403)', async () => {
    const res = await request(app)
      .patch(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${frontDeskToken}`)
      .send({ status: 'MAINTENANCE' });
    expect(res.status).toBe(403);
  });
});
