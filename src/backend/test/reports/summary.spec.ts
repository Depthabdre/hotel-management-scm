import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const suffix = Date.now();
const roomNumber = `RPT-${suffix}`;
const guestName = `RPT-GUEST-${suffix}`;
const userEmail = `rpt-${suffix}@example.com`;

const managerToken = signAccessToken({ sub: 1, role: Role.MANAGER });
const frontDeskToken = signAccessToken({ sub: 2, role: Role.FRONT_DESK });

// Isolated far-future window so no other test data lands in it (or the preceding delta window).
const FROM = '2035-06-01';
const TO = '2035-06-08';

let roomId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { firstName: 'R', lastName: 'P', email: userEmail, password: 'x', role: Role.MANAGER },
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
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `R-${suffix}` },
  });

  // A 3-night checked-out stay inside the window: 12000 total => 4000/night.
  const reservation = await prisma.reservation.create({
    data: {
      roomId,
      guestId: guest.id,
      createdById: user.id,
      checkIn: new Date(FROM),
      checkOut: new Date('2035-06-04'),
      adults: 1,
      source: 'WALK_IN',
      status: 'CHECKED_OUT',
      totalAmount: '12000',
    },
  });

  const folio = await prisma.folio.create({
    data: { reservationId: reservation.id, status: 'CLOSED' },
  });

  await prisma.invoice.create({
    data: {
      number: `INV-R-${suffix}`,
      folioId: folio.id,
      reservationId: reservation.id,
      billedTo: guestName,
      currency: 'ETB',
      subtotal: '15000',
      serviceCharge: '0',
      vat: '0',
      total: '15000',
      issuedById: user.id,
      status: 'ISSUED',
      issuedAt: new Date('2035-06-05'),
    },
  });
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

describe('GET /api/v1/reports/summary', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get(`/api/v1/reports/summary?from=${FROM}&to=${TO}`);
    expect(res.status).toBe(401);
  });

  it('forbids a non-reporting role (403)', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/summary?from=${FROM}&to=${TO}`)
      .set('Authorization', `Bearer ${frontDeskToken}`);
    expect(res.status).toBe(403);
  });

  it('rejects an invalid range (400)', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/summary?from=${TO}&to=${FROM}`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('computes occupancy, ADR, RevPAR, revenue, and deltas for the range (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/summary?from=${FROM}&to=${TO}`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.nights).toBe(7);
    expect(d.roomNightsSold).toBe(3);
    expect(d.adr).toBe('4000.00');
    expect(d.roomRevenue).toBe('12000.00');
    expect(d.totalRevenue).toBe('15000.00');
    expect(d.roomNightsAvailable).toBe(d.activeRooms * 7);
    expect(d.occupancyRate).toBeCloseTo(3 / d.roomNightsAvailable, 4);

    // preceding window has no data, so every delta is null
    expect(d.deltas).toBeDefined();
    expect(d.deltas.totalRevenue).toBeNull();
    expect(d.deltas.occupancyRate).toBeNull();
  });
});
