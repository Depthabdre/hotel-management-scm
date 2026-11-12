import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `VOID-${suffix}`;
const userEmail = `void-${suffix}@example.com`;
const guestName = `VOID-GUEST-${suffix}`;

let roomId: number;
let token: string;
let frontDeskToken: string;
let reservationId: number;
let itemId: number;
let voidableId: number; // ISSUED, no payments
let paidId: number; // has a payment

beforeAll(async () => {
  const user = await prisma.user.create({
    data: {
      firstName: 'Vo',
      lastName: 'Id',
      email: userEmail,
      password: 'x',
      role: Role.ACCOUNTANT,
    },
  });
  token = signAccessToken({ sub: user.id, role: user.role });
  frontDeskToken = signAccessToken({ sub: 998, role: Role.FRONT_DESK });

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
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `VOID-${suffix}` },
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
      status: 'CHECKED_OUT',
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
  itemId = folio.items[0].id;

  // voidable: claims the folio item
  const voidable = await prisma.invoice.create({
    data: {
      number: `INV-2028-V${String(suffix).slice(-5)}`,
      folioId: folio.id,
      reservationId: reservation.id,
      billedTo: guestName,
      currency: 'ETB',
      subtotal: '12000',
      serviceCharge: '1200',
      vat: '1980',
      total: '15180',
      issuedById: user.id,
      items: { connect: [{ id: itemId }] },
    },
  });
  voidableId = voidable.id;

  // paid: separate invoice with a completed payment
  const paid = await prisma.invoice.create({
    data: {
      number: `INV-2028-P${String(suffix).slice(-5)}`,
      folioId: folio.id,
      reservationId: reservation.id,
      billedTo: guestName,
      currency: 'ETB',
      subtotal: '12000',
      serviceCharge: '1200',
      vat: '1980',
      total: '15180',
      issuedById: user.id,
      status: 'PARTIALLY_PAID',
      payments: {
        create: { folioId: folio.id, amount: '5000', method: 'CASH', recordedById: user.id },
      },
    },
  });
  paidId = paid.id;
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

describe('PATCH /api/v1/invoices/:id/void', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).patch(`/api/v1/invoices/${voidableId}/void`);
    expect(res.status).toBe(401);
  });

  it('forbids front desk (403)', async () => {
    const res = await request(app)
      .patch(`/api/v1/invoices/${voidableId}/void`)
      .set('Authorization', `Bearer ${frontDeskToken}`);
    expect(res.status).toBe(403);
  });

  it('404 for a missing invoice', async () => {
    const res = await request(app)
      .patch('/api/v1/invoices/99999999/void')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('INVOICE_NOT_FOUND');
  });

  it('rejects voiding an invoice with payments (409 INVOICE_HAS_PAYMENTS)', async () => {
    const res = await request(app)
      .patch(`/api/v1/invoices/${paidId}/void`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INVOICE_HAS_PAYMENTS');
  });

  it('voids an unpaid invoice and releases its charges (200)', async () => {
    const res = await request(app)
      .patch(`/api/v1/invoices/${voidableId}/void`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('VOID');

    const item = await prisma.folioItem.findUnique({ where: { id: itemId } });
    expect(item?.invoiceId).toBeNull(); // released
  });

  it('rejects voiding an already void invoice (409 INVOICE_VOID)', async () => {
    const res = await request(app)
      .patch(`/api/v1/invoices/${voidableId}/void`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INVOICE_VOID');
  });

  it('allows re-invoicing the released charge (201)', async () => {
    const res = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({ reservationId, folioItemIds: [itemId] });

    expect(res.status).toBe(201);
    expect(res.body.data.total).toBe('15180');
  });
});
