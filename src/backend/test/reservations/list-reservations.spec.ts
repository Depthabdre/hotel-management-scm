import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `RESL-${suffix}`;
const guestName = `LIST-GUEST-${suffix}`;
const userEmail = `list-user-${suffix}@example.com`;

let roomId: number;
let guestId: number;
let token: string;
let olderId: number;
let newerId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: {
      firstName: 'List',
      lastName: 'Clerk',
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
      status: 'AVAILABLE',
      active: true,
    },
  });
  roomId = room.id;

  const guest = await prisma.guest.create({
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `L-${suffix}` },
  });
  guestId = guest.id;

  const older = await prisma.reservation.create({
    data: {
      roomId,
      guestId,
      createdById: user.id,
      checkIn: new Date('2027-01-05'),
      checkOut: new Date('2027-01-08'),
      adults: 2,
      source: 'WALK_IN',
      status: 'PENDING',
      totalAmount: '12000',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    },
  });
  olderId = older.id;

  const newer = await prisma.reservation.create({
    data: {
      roomId,
      guestId,
      createdById: user.id,
      checkIn: new Date('2027-02-05'),
      checkOut: new Date('2027-02-09'),
      adults: 1,
      source: 'ONLINE',
      status: 'CONFIRMED',
      totalAmount: '16000',
      createdAt: new Date('2026-01-02T00:00:00.000Z'),
    },
  });
  newerId = newer.id;

  await prisma.folio.create({
    data: {
      reservationId: olderId,
      status: 'OPEN',
      items: { create: { description: 'Room charge', amount: '4500', category: 'ROOM' } },
    },
  });

  const billedFolio = await prisma.folio.create({
    data: {
      reservationId: newerId,
      status: 'CLOSED',
      items: { create: { description: 'Room charge', amount: '16000', category: 'ROOM' } },
    },
    include: { items: true },
  });
  await prisma.invoice.create({
    data: {
      number: `INV-L-${suffix}`,
      folioId: billedFolio.id,
      reservationId: newerId,
      billedTo: guestName,
      currency: 'ETB',
      subtotal: '16000',
      serviceCharge: '0',
      vat: '0',
      total: '16000',
      issuedById: user.id,
      status: 'ISSUED',
      items: { connect: { id: billedFolio.items[0].id } },
    },
  });
});

afterAll(async () => {
  await prisma.folioItem.deleteMany({ where: { folio: { reservation: { roomId } } } });
  await prisma.invoice.deleteMany({ where: { reservation: { roomId } } });
  await prisma.folio.deleteMany({ where: { reservation: { roomId } } });
  await prisma.reservation.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.guest.deleteMany({ where: { fullName: guestName } });
  await prisma.user.deleteMany({ where: { email: userEmail } });
  await prisma.$disconnect();
});

describe('GET /api/v1/reservations', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get(`/api/v1/reservations?roomId=${roomId}`);
    expect(res.status).toBe(401);
  });

  it('lists reservations for the room with pagination meta', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?roomId=${roomId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 10, total: 2 });
  });

  it('filters by status', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?roomId=${roomId}&status=PENDING`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].status).toBe('PENDING');
  });

  it('filters by date window (overlap)', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?roomId=${roomId}&from=2027-02-01&to=2027-03-01`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].status).toBe('CONFIRMED');
  });

  it('serializes with date-only dates and embedded room/guest', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?roomId=${roomId}&status=PENDING`)
      .set('Authorization', `Bearer ${token}`);
    const r = res.body.data[0];
    expect(r.checkIn).toBe('2027-01-05');
    expect(r.nights).toBe(3);
    expect(r.room.number).toBe(roomNumber);
    expect(r.guest.fullName).toBe(guestName);
  });

  it('lists newest created first', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?guestId=${guestId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data[0].id).toBe(newerId);
    expect(res.body.data[1].id).toBe(olderId);
  });

  it('does not attach folioSummary by default', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?roomId=${roomId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.body.data[0].folioSummary).toBeUndefined();
  });

  it('hasUnbilledItems returns only reservations with uninvoiced folio items, each with a folioSummary', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?roomId=${roomId}&hasUnbilledItems=true`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe(olderId);
    expect(res.body.data[0].folioSummary.unbilledTotal).toBe('4500');
  });

  it('folioSummary includes the unbilled items', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations?roomId=${roomId}&hasUnbilledItems=true`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.body.data[0].folioSummary.unbilledItems).toEqual([
      { id: expect.any(Number), description: 'Room charge', amount: '4500', category: 'ROOM' },
    ]);
  });
});
