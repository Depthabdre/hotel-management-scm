import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `PAY-${suffix}`;
const userEmail = `pay-${suffix}@example.com`;
const guestName = `PAY-GUEST-${suffix}`;
const housekeepingToken = signAccessToken({ sub: 999, role: Role.HOUSE_KEEPING });

let roomId: number;
let token: string;
let payableId: number; // ISSUED, total 15180, used for partial then full
let freshId: number; // ISSUED, total 15180, used for the overpayment case
let voidId: number; // VOID

async function seedInvoice(
  userId: number,
  reservationId: number,
  folioId: number,
  status: 'ISSUED' | 'VOID',
) {
  return prisma.invoice.create({
    data: {
      number: `INV-2028-${Math.floor(Math.random() * 1e6)
        .toString()
        .padStart(6, '0')}`,
      folioId,
      reservationId,
      billedTo: guestName,
      currency: 'ETB',
      subtotal: '12000',
      serviceCharge: '1200',
      vat: '1980',
      total: '15180',
      issuedById: userId,
      status,
    },
  });
}

beforeAll(async () => {
  const user = await prisma.user.create({
    data: {
      firstName: 'Pa',
      lastName: 'Yer',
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
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `PAY-${suffix}` },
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
  const folio = await prisma.folio.create({
    data: { reservationId: reservation.id, status: 'CLOSED', closedAt: new Date() },
  });

  payableId = (await seedInvoice(user.id, reservation.id, folio.id, 'ISSUED')).id;
  freshId = (await seedInvoice(user.id, reservation.id, folio.id, 'ISSUED')).id;
  voidId = (await seedInvoice(user.id, reservation.id, folio.id, 'VOID')).id;
});

afterAll(async () => {
  await prisma.payment.deleteMany({ where: { invoice: { reservation: { roomId } } } });
  await prisma.invoice.deleteMany({ where: { reservation: { roomId } } });
  await prisma.folio.deleteMany({ where: { reservation: { roomId } } });
  await prisma.reservation.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.guest.deleteMany({ where: { fullName: guestName } });
  await prisma.user.deleteMany({ where: { email: userEmail } });
  await prisma.$disconnect();
});

describe('POST /api/v1/invoices/:id/payments', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app)
      .post(`/api/v1/invoices/${payableId}/payments`)
      .send({ amount: 100, method: 'CASH' });
    expect(res.status).toBe(401);
  });

  it('forbids housekeeping (403)', async () => {
    const res = await request(app)
      .post(`/api/v1/invoices/${payableId}/payments`)
      .set('Authorization', `Bearer ${housekeepingToken}`)
      .send({ amount: 100, method: 'CASH' });
    expect(res.status).toBe(403);
  });

  it('404 for a missing invoice', async () => {
    const res = await request(app)
      .post('/api/v1/invoices/99999999/payments')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 100, method: 'CASH' });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('INVOICE_NOT_FOUND');
  });

  it('records a partial payment and marks the invoice PARTIALLY_PAID (201)', async () => {
    const res = await request(app)
      .post(`/api/v1/invoices/${payableId}/payments`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 5180, method: 'CASH', reference: 'POS-1' });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('PARTIALLY_PAID');
    expect(res.body.data.amountPaid).toBe('5180.00');
    expect(res.body.data.balance).toBe('10000.00');
    expect(res.body.data.paidAt).toBeNull();
    expect(res.body.data.payments).toHaveLength(1);
  });

  it('records the remainder and marks the invoice PAID (201)', async () => {
    const res = await request(app)
      .post(`/api/v1/invoices/${payableId}/payments`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 10000, method: 'TELEBIRR', reference: 'TB-99' });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('PAID');
    expect(res.body.data.amountPaid).toBe('15180.00');
    expect(res.body.data.balance).toBe('0.00');
    expect(res.body.data.paidAt).toBeTruthy();
    expect(res.body.data.payments).toHaveLength(2);
  });

  it('rejects a payment over the balance (400 OVERPAYMENT)', async () => {
    const res = await request(app)
      .post(`/api/v1/invoices/${freshId}/payments`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 20000, method: 'CASH' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('OVERPAYMENT');
  });

  it('rejects paying a void invoice (409 INVOICE_VOID)', async () => {
    const res = await request(app)
      .post(`/api/v1/invoices/${voidId}/payments`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 100, method: 'CASH' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INVOICE_VOID');
  });
});
