import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const ownerToken = signAccessToken({ sub: 1, role: Role.OWNER });
const frontDeskToken = signAccessToken({ sub: 2, role: Role.FRONT_DESK });

let deluxeId: number;
const roomBody = () => ({ floor: 3, roomTypeId: deluxeId });
const created: string[] = [];

beforeAll(async () => {
  deluxeId = await roomTypeId('Deluxe');
});
const uniqueNumber = () => {
  const n = `TEST-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  created.push(n);
  return n;
};

afterAll(async () => {
  await prisma.room.deleteMany({ where: { number: { in: created } } });
  await prisma.$disconnect();
});

describe('POST /api/v1/rooms', () => {
  it('creates a room (201) carrying the price and capacity of its type', async () => {
    const number = uniqueNumber();
    const res = await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ number, ...roomBody() });

    expect(res.status).toBe(201);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.type.name).toBe('Deluxe');
    expect(Number(res.body.data.type.basePrice)).toBeGreaterThan(0);
    expect(res.body.data.type.capacity).toBeGreaterThan(0);
  });

  it('rejects a duplicate number (409 ALREADY_EXISTS)', async () => {
    const number = uniqueNumber();
    await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ number, ...roomBody() });
    const res = await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ number, ...roomBody() });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ALREADY_EXISTS');
  });

  it('rejects a missing room type (400 VALIDATION_ERROR)', async () => {
    const res = await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ number: uniqueNumber(), floor: 3 });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('refuses to open a room as already occupied', async () => {
    const res = await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ number: uniqueNumber(), ...roomBody(), status: 'OCCUPIED' });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('forbids a non-manage role (403)', async () => {
    const res = await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${frontDeskToken}`)
      .send({ number: uniqueNumber(), ...roomBody() });

    expect(res.status).toBe(403);
  });

  it('requires authentication (401)', async () => {
    const res = await request(app)
      .post('/api/v1/rooms')
      .send({ number: uniqueNumber(), ...roomBody() });
    expect(res.status).toBe(401);
  });

  it('coerces a room type id sent as a string', async () => {
    const number = `STR-${Date.now()}`;
    const singleId = await roomTypeId('Single');
    const res = await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ number, floor: '1', roomTypeId: String(singleId) });
    expect(res.status).toBe(201);
    expect(res.body.data.type.id).toBe(singleId);
    await prisma.room.deleteMany({ where: { number } });
  });
});
