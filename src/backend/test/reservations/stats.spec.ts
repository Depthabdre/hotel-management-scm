import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `RST-${suffix}`;
const userEmail = `rst-${suffix}@example.com`;
const guestName = `RST-GUEST-${suffix}`;
const token = signAccessToken({ sub: 1, role: Role.MANAGER });

let roomId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: {
      firstName: 'R',
      lastName: 'St',
      email: userEmail,
      password: 'x',
      role: Role.FRONT_DESK,
    },
  });
  const room = await prisma.room.create({
    data: { number: roomNumber, floor: 1, roomTypeId: await roomTypeId('Deluxe') },
  });
  roomId = room.id;
  const guest = await prisma.guest.create({
    data: { fullName: guestName, phone: '1', idType: 'PASSPORT', idCode: `RST-${suffix}` },
  });

  await prisma.reservation.createMany({
    data: [
      {
        roomId,
        guestId: guest.id,
        createdById: user.id,
        checkIn: new Date('2028-06-01'),
        checkOut: new Date('2028-06-03'),
        adults: 1,
        source: 'WALK_IN',
        status: 'PENDING',
        totalAmount: '8000',
      },
      {
        roomId,
        guestId: guest.id,
        createdById: user.id,
        checkIn: new Date('2028-07-01'),
        checkOut: new Date('2028-07-03'),
        adults: 1,
        source: 'WALK_IN',
        status: 'CONFIRMED',
        totalAmount: '8000',
      },
    ],
  });
});

afterAll(async () => {
  await prisma.reservation.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.guest.deleteMany({ where: { fullName: guestName } });
  await prisma.user.deleteMany({ where: { email: userEmail } });
  await prisma.$disconnect();
});

describe('GET /api/v1/reservations/stats', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get('/api/v1/reservations/stats');
    expect(res.status).toBe(401);
  });

  it('returns status counts with a consistent total (200)', async () => {
    const res = await request(app)
      .get('/api/v1/reservations/stats')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const s = res.body.data;
    expect(s.pending).toBeGreaterThanOrEqual(1);
    expect(s.confirmed).toBeGreaterThanOrEqual(1);
    expect(s.pending + s.confirmed + s.checkedIn + s.checkedOut + s.cancelled + s.noShow).toBe(
      s.total,
    );
  });
});
