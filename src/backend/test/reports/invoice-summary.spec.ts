import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const suffix = Date.now();
const roomNumber = `RPTI-${suffix}`;
const guestName = `RPTI-GUEST-${suffix}`;
const userEmail = `rpti-${suffix}@example.com`;

const managerToken = signAccessToken({ sub: 1, role: Role.MANAGER });

const FROM = '2037-01-01';
const TO = '2037-01-08';

let roomId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { firstName: 'I', lastName: 'S', email: userEmail, password: 'x', role: Role.MANAGER },
  });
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
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `I-${suffix}` },
  });
  const reservation = await prisma.reservation.create({
    data: {
      roomId,
      guestId: guest.id,
      createdById: user.id,
      checkIn: new Date('2037-01-02'),
      checkOut: new Date('2037-01-04'),
      adults: 1,
      source: 'WALK_IN',
      status: 'CHECKED_OUT',
      totalAmount: '8000',
    },
  });
  const folio = await prisma.folio.create({
    data: { reservationId: reservation.id, status: 'CLOSED' },
  });

  const mk = (n: number, status: 'PAID' | 'PARTIALLY_PAID' | 'ISSUED', total: string) => ({
    number: `INV-I-${suffix}-${n}`,
    folioId: folio.id,
    reservationId: reservation.id,
    billedTo: guestName,
    currency: 'ETB',
    subtotal: total,
    serviceCharge: '0',
    vat: '0',
    total,
    issuedById: user.id,
    status,
    issuedAt: new Date('2037-01-03'),
  });
  await prisma.invoice.create({ data: mk(1, 'PAID', '5000') });
  await prisma.invoice.create({ data: mk(2, 'PARTIALLY_PAID', '3000') });
  await prisma.invoice.create({ data: mk(3, 'ISSUED', '2000') });
});

afterAll(async () => {
  await prisma.invoice.deleteMany({ where: { reservation: { roomId } } });
  await prisma.folio.deleteMany({ where: { reservation: { roomId } } });
  await prisma.reservation.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.guest.deleteMany({ where: { fullName: guestName } });
  await prisma.user.deleteMany({ where: { email: userEmail } });
  await prisma.$disconnect();
});

describe('GET /api/v1/reports/invoice-summary', () => {
  it('breaks invoices down by status for the range (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/invoice-summary?from=${FROM}&to=${TO}`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.counts).toMatchObject({ paid: 1, partiallyPaid: 1, unpaid: 1 });
    expect(d.percentages).toMatchObject({ paid: 33, partiallyPaid: 33, unpaid: 33 });
    expect(d.amounts).toMatchObject({
      paid: '5000.00',
      partiallyPaid: '3000.00',
      unpaid: '2000.00',
    });
  });
});
