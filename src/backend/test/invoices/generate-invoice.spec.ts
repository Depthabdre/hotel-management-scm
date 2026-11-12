import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `INV-${suffix}`;
const userEmail = `inv-${suffix}@example.com`;
const guestName = `INV-GUEST-${suffix}`;
const housekeepingToken = signAccessToken({ sub: 999, role: Role.HOUSE_KEEPING });

let roomId: number;
let guestId: number;
let token: string;
let reservationId: number; // has a folio with one ROOM item
let noFolioReservationId: number; // CONFIRMED, no folio yet

beforeAll(async () => {
  const user = await prisma.user.create({
    data: {
      firstName: 'In',
      lastName: 'Voice',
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
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `INV-${suffix}` },
  });
  guestId = guest.id;

  // reservation with a folio holding one ROOM item of 12000
  const reservation = await prisma.reservation.create({
    data: {
      roomId,
      guestId,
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
  reservationId = reservation.id;
  await prisma.folio.create({
    data: {
      reservationId: reservation.id,
      status: 'OPEN',
      items: {
        create: { description: 'Room charge (3 nights)', amount: '12000', category: 'ROOM' },
      },
    },
  });

  // a second reservation with NO folio, for the 404 case
  const noFolio = await prisma.reservation.create({
    data: {
      roomId,
      guestId,
      createdById: user.id,
      checkIn: new Date('2028-08-01'),
      checkOut: new Date('2028-08-03'),
      adults: 1,
      source: 'WALK_IN',
      status: 'CONFIRMED',
      totalAmount: '8000',
    },
  });
  noFolioReservationId = noFolio.id;
});

afterAll(async () => {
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

describe('POST /api/v1/invoices', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).post('/api/v1/invoices').send({ reservationId });
    expect(res.status).toBe(401);
  });

  it('forbids housekeeping (403)', async () => {
    const res = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${housekeepingToken}`)
      .send({ reservationId });
    expect(res.status).toBe(403);
  });

  it('404 when the reservation has no folio', async () => {
    const res = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({ reservationId: noFolioReservationId });
    expect(res.status).toBe(404);
  });

  it('generates an invoice with correct VAT and total (201)', async () => {
    const res = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({ reservationId });

    expect(res.status).toBe(201);
    expect(res.body.data.subtotal).toBe('12000');
    expect(res.body.data.serviceCharge).toBe('1200');
    expect(res.body.data.vat).toBe('1980');
    expect(res.body.data.total).toBe('15180');
    expect(res.body.data.number).toMatch(/^INV-\d{4}-\d{6}$/);
    expect(res.body.data.balance).toBe('15180.00');
    expect(res.body.data.items).toHaveLength(1);
  });

  it('rejects generating again when all items are already invoiced (400 FOLIO_EMPTY)', async () => {
    const res = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({ reservationId });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('FOLIO_EMPTY');
  });
});
