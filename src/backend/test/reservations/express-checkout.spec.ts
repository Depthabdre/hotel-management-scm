import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `EXP-${suffix}`;
const userEmail = `exp-${suffix}@example.com`;
const guestName = `EXP-GUEST-${suffix}`;

let roomId: number;
let token: string;
let checkedInId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: {
      firstName: 'Ex',
      lastName: 'Press',
      email: userEmail,
      password: 'x',
      role: Role.FRONT_DESK,
    },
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
    data: {
      fullName: guestName,
      phone: '123',
      email: `${suffix}@guest.test`,
      idType: 'PASSPORT',
      idCode: `EXP-${suffix}`,
    },
  });

  const reservation = await prisma.reservation.create({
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
  checkedInId = reservation.id;

  await prisma.folio.create({
    data: {
      reservationId: reservation.id,
      status: 'OPEN',
      items: {
        create: { description: 'Room charge (3 nights)', amount: '12000', category: 'ROOM' },
      },
    },
  });
});

afterAll(async () => {
  await prisma.houseKeepingTask.deleteMany({ where: { roomId } }); // <-- add this
  await prisma.payment.deleteMany({ where: { invoice: { reservation: { roomId } } } });
  await prisma.invoice.deleteMany({ where: { reservation: { roomId } } });
  await prisma.folioItem.deleteMany({ where: { folio: { reservation: { roomId } } } });
  await prisma.folio.deleteMany({ where: { reservation: { roomId } } });
  await prisma.reservation.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.guest.deleteMany({ where: { fullName: guestName } });
  await prisma.user.deleteMany({ where: { email: userEmail } });
  await prisma.$disconnect();
});

describe('POST /api/v1/reservations/:id/check-out (express)', () => {
  it('checks out and auto-generates an invoice when express is true (200)', async () => {
    const res = await request(app)
      .post(`/api/v1/reservations/${checkedInId}/check-out`)
      .set('Authorization', `Bearer ${token}`)
      .send({ express: true });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('CHECKED_OUT');

    const invoices = await prisma.invoice.findMany({ where: { reservationId: checkedInId } });
    expect(invoices).toHaveLength(1);
    expect(invoices[0].total.toString()).toBe('15180');
  });
});
