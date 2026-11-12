import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `INVG-${suffix}`;
const userEmail = `invg-${suffix}@example.com`;
const guestName = `INVG-GUEST-${suffix}`;

let roomId: number;
let token: string;
let reservationId: number;
let invoiceId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: {
      firstName: 'In',
      lastName: 'Voice',
      email: userEmail,
      password: 'x',
      role: Role.ACCOUNTANT,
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
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `INVG-${suffix}` },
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
  reservationId = reservation.id;

  const folio = await prisma.folio.create({
    data: {
      reservationId: reservation.id,
      status: 'CLOSED',
      closedAt: new Date(),
      items: {
        create: { description: 'Room charge (3 nights)', amount: '12000', category: 'ROOM' },
      },
    },
    include: { items: true },
  });

  // seed an invoice directly (this spec tests reads, not generation)
  const invoice = await prisma.invoice.create({
    data: {
      number: `INV-2028-${String(suffix).slice(-6)}`,
      folioId: folio.id,
      reservationId: reservation.id,
      billedTo: guestName,
      currency: 'ETB',
      subtotal: '12000',
      serviceCharge: '1200',
      vat: '1980',
      total: '15180',
      issuedById: user.id,
      items: { connect: [{ id: folio.items[0].id }] },
    },
  });
  invoiceId = invoice.id;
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

describe('GET /api/v1/invoices/:id', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get(`/api/v1/invoices/${invoiceId}`);
    expect(res.status).toBe(401);
  });

  it('returns the invoice with items and a balance (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/invoices/${invoiceId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(invoiceId);
    expect(res.body.data.total).toBe('15180');
    expect(res.body.data.amountPaid).toBe('0.00');
    expect(res.body.data.balance).toBe('15180.00');
    expect(res.body.data.items).toHaveLength(1);
  });

  it('returns 400 for an invalid id', async () => {
    const res = await request(app)
      .get('/api/v1/invoices/abc')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  it('returns 404 for a missing invoice', async () => {
    const res = await request(app)
      .get('/api/v1/invoices/99999999')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('INVOICE_NOT_FOUND');
  });
});

describe('GET /api/v1/invoices', () => {
  it('lists invoices filtered by reservation (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/invoices?reservationId=${reservationId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.meta).toMatchObject({ page: 1 });
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe(invoiceId);
  });
});
