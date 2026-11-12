import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const suffix = Date.now();
const roomNumber = `RPTS-${suffix}`;
const guestName = `RPTS-GUEST-${suffix}`;
const userEmail = `rpts-${suffix}@example.com`;

const managerToken = signAccessToken({ sub: 1, role: Role.MANAGER });

const FROM = '2036-03-01';
const TO = '2036-03-05';

let roomId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { firstName: 'S', lastName: 'R', email: userEmail, password: 'x', role: Role.MANAGER },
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
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `S-${suffix}` },
  });

  // Stay covers 2036-03-01 and 2036-03-02 (checkout day 03-03 is not occupied).
  const reservation = await prisma.reservation.create({
    data: {
      roomId,
      guestId: guest.id,
      createdById: user.id,
      checkIn: new Date(FROM),
      checkOut: new Date('2036-03-03'),
      adults: 1,
      source: 'WALK_IN',
      status: 'CHECKED_OUT',
      totalAmount: '8000',
    },
  });

  const folio = await prisma.folio.create({
    data: { reservationId: reservation.id, status: 'CLOSED' },
  });
  await prisma.invoice.create({
    data: {
      number: `INV-S-${suffix}`,
      folioId: folio.id,
      reservationId: reservation.id,
      billedTo: guestName,
      currency: 'ETB',
      subtotal: '5000',
      serviceCharge: '0',
      vat: '0',
      total: '5000',
      issuedById: user.id,
      status: 'ISSUED',
      issuedAt: new Date('2036-03-02'),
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

describe('GET /api/v1/reports/occupancy', () => {
  it('returns one entry per day with occupied counts (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/occupancy?from=${FROM}&to=${TO}`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.map((d: { date: string }) => d.date)).toEqual([
      '2036-03-01',
      '2036-03-02',
      '2036-03-03',
      '2036-03-04',
    ]);
    expect(res.body.data.map((d: { occupied: number }) => d.occupied)).toEqual([1, 1, 0, 0]);
  });

  it('buckets by month with by=month', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/occupancy?from=${FROM}&to=${TO}&by=month`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].date).toBe('2036-03-01');
    expect(res.body.data[0].occupied).toBeCloseTo(0.5, 2); // (1+1+0+0)/4
  });

  it('buckets by week with by=week', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/occupancy?from=${FROM}&to=${TO}&by=week`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(200);
    // each bucket is labelled with its week's Monday
    for (const d of res.body.data) expect(new Date(d.date).getUTCDay()).toBe(1);
    expect(res.body.data.some((d: { occupied: number }) => d.occupied > 0)).toBe(true);
  });
});

describe('GET /api/v1/reports/revenue', () => {
  it('returns one entry per day, zero-filled (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/revenue?from=${FROM}&to=${TO}`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(200);
    const byDate = Object.fromEntries(
      res.body.data.map((d: { date: string; revenue: string }) => [d.date, d.revenue]),
    );
    expect(byDate['2036-03-02']).toBe('5000.00');
    expect(byDate['2036-03-01']).toBe('0.00');
  });

  it('buckets by month with by=month', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/revenue?from=${FROM}&to=${TO}&by=month`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({ date: '2036-03-01', revenue: '5000.00' });
  });

  it('buckets by week with by=week', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/revenue?from=${FROM}&to=${TO}&by=week`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(200);
    for (const d of res.body.data) expect(new Date(d.date).getUTCDay()).toBe(1);
    const sum = res.body.data.reduce(
      (s: number, d: { revenue: string }) => s + Number(d.revenue),
      0,
    );
    expect(sum).toBe(5000); // total preserved across weekly buckets
  });
});
