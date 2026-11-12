import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `PDF-${suffix}`;
const userEmail = `pdf-${suffix}@example.com`;
const guestName = `PDF-GUEST-${suffix}`;

let roomId: number;
let token: string;
let invoiceId: number;
let invoiceNumber: string;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: {
      firstName: 'Pd',
      lastName: 'Ef',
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
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `PDF-${suffix}` },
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

  invoiceNumber = `INV-2028-${String(suffix).slice(-6)}`;
  const invoice = await prisma.invoice.create({
    data: {
      number: invoiceNumber,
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
      items: { connect: [{ id: folio.items[0].id }] },
      payments: {
        create: {
          folioId: folio.id,
          amount: '5000',
          method: 'CASH',
          reference: 'POS-7',
          recordedById: user.id,
        },
      },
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

const asBuffer = (res: NodeJS.ReadableStream, cb: (err: Error | null, body: Buffer) => void) => {
  const data: Buffer[] = [];
  res.on('data', (c: Buffer) => data.push(c));
  res.on('end', () => cb(null, Buffer.concat(data)));
};

describe('GET /api/v1/invoices/:id/pdf', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get(`/api/v1/invoices/${invoiceId}/pdf`);
    expect(res.status).toBe(401);
  });

  it('404 for a missing invoice', async () => {
    const res = await request(app)
      .get('/api/v1/invoices/99999999/pdf')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('INVOICE_NOT_FOUND');
  });

  it('returns a PDF attachment (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/invoices/${invoiceId}/pdf`)
      .set('Authorization', `Bearer ${token}`)
      .responseType('blob');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/pdf/);
    expect(res.headers['content-disposition']).toContain(`${invoiceNumber}.pdf`);
    expect(res.body).toBeInstanceOf(Buffer);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.subarray(0, 4).toString()).toBe('%PDF');
  });
});
