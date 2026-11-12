import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const suffix = Date.now();
const roomNumber = `RPTP-${suffix}`;
const guestName = `RPTP-GUEST-${suffix}`;
const userEmail = `rptp-${suffix}@example.com`;

const managerToken = signAccessToken({ sub: 1, role: Role.MANAGER });
const frontDeskToken = signAccessToken({ sub: 2, role: Role.FRONT_DESK });

const FROM = '2036-04-01';
const TO = '2036-04-08';

let roomId: number;
let staffId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: {
      firstName: 'Perf',
      lastName: 'Staff',
      email: userEmail,
      password: 'x',
      role: Role.FRONT_DESK,
    },
  });
  staffId = user.id;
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
  const guest = await prisma.guest.create({
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `P-${suffix}` },
  });

  for (const day of ['2036-04-02', '2036-04-03']) {
    await prisma.reservation.create({
      data: {
        roomId,
        guestId: guest.id,
        createdById: staffId,
        checkIn: new Date('2036-04-10'),
        checkOut: new Date('2036-04-12'),
        adults: 1,
        source: 'WALK_IN',
        status: 'CONFIRMED',
        totalAmount: '8000',
        createdAt: new Date(`${day}T00:00:00.000Z`),
      },
    });
  }

  await prisma.houseKeepingTask.createMany({
    data: [
      {
        roomId,
        taskType: 'CLEANING',
        status: 'DONE',
        createdById: staffId,
        createdAt: new Date('2036-04-02T00:00:00.000Z'),
      },
      {
        roomId,
        taskType: 'CLEANING',
        status: 'DONE',
        createdById: staffId,
        createdAt: new Date('2036-04-03T00:00:00.000Z'),
      },
      {
        roomId,
        taskType: 'MAINTENANCE',
        status: 'PENDING',
        createdById: staffId,
        createdAt: new Date('2036-04-04T00:00:00.000Z'),
      },
    ],
  });
});

afterAll(async () => {
  await prisma.houseKeepingTask.deleteMany({ where: { roomId } });
  await prisma.reservation.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.guest.deleteMany({ where: { fullName: guestName } });
  await prisma.user.deleteMany({ where: { email: userEmail } });
  await prisma.$disconnect();
});

describe('GET /api/v1/reports/staff-performance', () => {
  it('forbids a non-reporting role (403)', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/staff-performance?from=${FROM}&to=${TO}`)
      .set('Authorization', `Bearer ${frontDeskToken}`);
    expect(res.status).toBe(403);
  });

  it('reports bookings per staff and the housekeeping completion rate (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/staff-performance?from=${FROM}&to=${TO}`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(200);

    const mine = res.body.data.byStaff.find((s: { userId: number }) => s.userId === staffId);
    expect(mine).toMatchObject({
      userId: staffId,
      name: 'Perf Staff',
      role: 'FRONT_DESK',
      bookingsCreated: 2,
    });

    expect(res.body.data.housekeeping).toEqual({
      completed: 2,
      total: 3,
      completionRate: expect.closeTo(2 / 3, 4),
    });
  });
});
