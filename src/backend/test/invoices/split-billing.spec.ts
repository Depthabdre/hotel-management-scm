import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `SPL-${suffix}`;
const userEmail = `spl-${suffix}@example.com`;
const guestName = `SPL-GUEST-${suffix}`;

let roomId: number;
let token: string;
let reservationId: number;
let roomItemId: number;
let mealItemId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: {
      firstName: 'Sp',
      lastName: 'Lit',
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
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `SPL-${suffix}` },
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
        create: [
          { description: 'Room charge (3 nights)', amount: '12000', category: 'ROOM' },
          { description: 'Restaurant', amount: '2000', category: 'RESTAURANT' },
        ],
      },
    },
    include: { items: true },
  });
  roomItemId = folio.items.find((i) => i.category === 'ROOM')!.id;
  mealItemId = folio.items.find((i) => i.category === 'RESTAURANT')!.id;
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

describe('POST /api/v1/invoices (split billing)', () => {
  it('rejects an item that is not on the folio (400 INVALID_FOLIO_ITEMS)', async () => {
    const res = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({ reservationId, folioItemIds: [99999999] });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_FOLIO_ITEMS');
  });

  it('invoices only the room charge to the guest (201)', async () => {
    const res = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({ reservationId, folioItemIds: [roomItemId] });

    expect(res.status).toBe(201);
    expect(res.body.data.billedTo).toBe(guestName);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.subtotal).toBe('12000');
    expect(res.body.data.total).toBe('15180');
  });

  it('rejects re-invoicing an already invoiced item (400 INVALID_FOLIO_ITEMS)', async () => {
    const res = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({ reservationId, folioItemIds: [roomItemId] });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_FOLIO_ITEMS');
  });

  it('invoices the meals to a company (201)', async () => {
    const res = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({ reservationId, folioItemIds: [mealItemId], billedTo: 'Horan Technologies PLC' });

    expect(res.status).toBe(201);
    expect(res.body.data.billedTo).toBe('Horan Technologies PLC');
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.subtotal).toBe('2000');
    expect(res.body.data.serviceCharge).toBe('200');
    expect(res.body.data.vat).toBe('330'); // (2000 + 200) * 0.15
    expect(res.body.data.total).toBe('2530');
  });

  it('reports the folio fully allocated once both splits are issued (400 FOLIO_EMPTY)', async () => {
    const res = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({ reservationId });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('FOLIO_EMPTY');
  });

  it('lists both invoices for the reservation', async () => {
    const res = await request(app)
      .get(`/api/v1/invoices?reservationId=${reservationId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });
});
