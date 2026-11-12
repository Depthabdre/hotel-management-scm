import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `CO-${suffix}`;
const userEmail = `co-${suffix}@example.com`;
const guestName = `CO-GUEST-${suffix}`;
const housekeepingToken = signAccessToken({ sub: 999, role: Role.HOUSE_KEEPING });

let roomId: number;
let token: string;
let checkedInId: number;
let confirmedId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { firstName: 'C', lastName: 'O', email: userEmail, password: 'x', role: Role.FRONT_DESK },
  });
  token = signAccessToken({ sub: user.id, role: user.role });

  const room = await prisma.room.create({
    data: {
      number: roomNumber,
      floor: 1,
      roomTypeId: await roomTypeId('Deluxe'),
      status: 'OCCUPIED',
      active: true,
    },
  });
  roomId = room.id;

  const guest = await prisma.guest.create({
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `CO-${suffix}` },
  });

  const checkedIn = await prisma.reservation.create({
    data: {
      roomId,
      guestId: guest.id,
      createdById: user.id,
      checkIn: new Date('2028-06-01'),
      checkOut: new Date('2028-06-04'),
      adults: 1,
      source: 'WALK_IN',
      status: 'CHECKED_IN',
      checkedInAt: new Date(),
      totalAmount: '12000',
    },
  });
  checkedInId = checkedIn.id;
  await prisma.folio.create({
    data: {
      reservationId: checkedIn.id,
      status: 'OPEN',
      items: {
        create: { description: 'Room charge (3 nights)', amount: '12000', category: 'ROOM' },
      },
    },
  });

  const confirmed = await prisma.reservation.create({
    data: {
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
  });
  confirmedId = confirmed.id;
});

afterAll(async () => {
  await prisma.houseKeepingTask.deleteMany({ where: { roomId } });
  await prisma.folioItem.deleteMany({ where: { folio: { reservation: { roomId } } } });
  await prisma.folio.deleteMany({ where: { reservation: { roomId } } });
  await prisma.reservation.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.guest.deleteMany({ where: { fullName: guestName } });
  await prisma.user.deleteMany({ where: { email: userEmail } });
  await prisma.$disconnect();
});

describe('POST /api/v1/reservations/:id/check-out', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).post(`/api/v1/reservations/${checkedInId}/check-out`);
    expect(res.status).toBe(401);
  });

  it('forbids a non-booking role (403)', async () => {
    const res = await request(app)
      .post(`/api/v1/reservations/${checkedInId}/check-out`)
      .set('Authorization', `Bearer ${housekeepingToken}`);
    expect(res.status).toBe(403);
  });

  it('rejects checking out a CONFIRMED reservation (409)', async () => {
    const res = await request(app)
      .post(`/api/v1/reservations/${confirmedId}/check-out`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INVALID_STATUS_TRANSITION');
  });

  it('checks out a CHECKED_IN reservation (200)', async () => {
    const res = await request(app)
      .post(`/api/v1/reservations/${checkedInId}/check-out`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('CHECKED_OUT');
    expect(res.body.data.checkedOutAt).toBeTruthy();
    expect(res.body.data.folio.status).toBe('CLOSED');
    expect(res.body.data.housekeepingTask.taskType).toBe('CLEANING');
    expect(res.body.data.housekeepingTask.status).toBe('PENDING');

    const room = await prisma.room.findUnique({ where: { id: roomId } });
    expect(room?.status).toBe('CLEANING');
    const task = await prisma.houseKeepingTask.findFirst({ where: { roomId } });
    expect(task).toBeTruthy();
  });

  it('rejects an already CHECKED_OUT reservation (409)', async () => {
    const res = await request(app)
      .post(`/api/v1/reservations/${checkedInId}/check-out`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(409);
  });
});
