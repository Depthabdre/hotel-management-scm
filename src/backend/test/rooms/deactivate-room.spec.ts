import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const ownerToken = signAccessToken({ sub: 1, role: Role.OWNER });
const frontDeskToken = signAccessToken({ sub: 2, role: Role.FRONT_DESK });
const prefix = `DEL-${Date.now()}`;
const created: string[] = [];
let roomId: number;

beforeAll(async () => {
  const number = `${prefix}-A`;
  created.push(number);
  const room = await prisma.room.create({
    data: { number, floor: 1, roomTypeId: await roomTypeId('Deluxe') },
  });
  roomId = room.id;
});

afterAll(async () => {
  await prisma.room.deleteMany({ where: { number: { in: created } } });
  await prisma.$disconnect();
});

describe('DELETE /api/v1/rooms/:id', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).delete(`/api/v1/rooms/${roomId}`);
    expect(res.status).toBe(401);
  });

  it('forbids a non-manage role (403)', async () => {
    const res = await request(app)
      .delete(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${frontDeskToken}`);
    expect(res.status).toBe(403);
  });

  it('returns 400 INVALID_ID for a non-numeric id', async () => {
    const res = await request(app)
      .delete('/api/v1/rooms/abc')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_ID');
  });

  it('returns 404 for a missing room', async () => {
    const res = await request(app)
      .delete('/api/v1/rooms/99999999')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('ROOM_NOT_FOUND');
  });

  it('deactivates the room (200, active=false) and hides it from the default list', async () => {
    const res = await request(app)
      .delete(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.active).toBe(false);

    const list = await request(app)
      .get('/api/v1/rooms?limit=100')
      .set('Authorization', `Bearer ${ownerToken}`);
    const nums = list.body.data.map((r: { number: string }) => r.number);
    expect(nums).not.toContain(`${prefix}-A`);
  });
});
