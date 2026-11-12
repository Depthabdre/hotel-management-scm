import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const token = signAccessToken({ sub: 1, role: Role.OWNER });
const roomNumber = `GET-${Date.now()}`;
let roomId: number;

beforeAll(async () => {
  const room = await prisma.room.create({
    data: {
      number: roomNumber,
      floor: 1,
      roomTypeId: await roomTypeId('Deluxe'),
      status: 'AVAILABLE',
      active: true,
    },
  });
  roomId = room.id;
});

afterAll(async () => {
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.$disconnect();
});

describe('GET /api/v1/rooms/:id', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get(`/api/v1/rooms/${roomId}`);
    expect(res.status).toBe(401);
  });

  it('returns 400 INVALID_ID for a non-numeric id', async () => {
    const res = await request(app).get('/api/v1/rooms/abc').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_ID');
  });

  it('returns 404 for a missing room', async () => {
    const res = await request(app)
      .get('/api/v1/rooms/99999999')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('ROOM_NOT_FOUND');
  });

  it('returns the room (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(roomId);
    expect(res.body.data.number).toBe(roomNumber);
  });
});
