import request from 'supertest';
import { ReservationStatus } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { bookingService } from '../../src/services/booking.service';
import { roomTypeId } from '../helpers/room-type';

const suffix = Date.now();
const tag = `OB${suffix}`.slice(0, 10);
const iso = (d: Date) => d.toISOString().slice(0, 10);

// Far-future dates keep this independent of other suites.
const from = new Date('2033-03-10');
const to = new Date('2033-03-13');

let smallRoomId: number;
let bigRoomId: number;

beforeAll(async () => {
  const small = await prisma.room.create({
    data: {
      number: `${tag}-S`,
      floor: 1,
      roomTypeId: await roomTypeId('Single', { basePrice: 1000, capacity: 1 }),
      status: 'AVAILABLE',
      active: true,
    },
  });
  smallRoomId = small.id;

  const big = await prisma.room.create({
    data: {
      number: `${tag}-B`,
      floor: 1,
      roomTypeId: await roomTypeId('Family', { basePrice: 3000, capacity: 4 }),
      status: 'AVAILABLE',
      active: true,
    },
  });
  bigRoomId = big.id;
});

afterAll(async () => {
  const rooms = [smallRoomId, bigRoomId];
  const reservations = await prisma.reservation.findMany({ where: { roomId: { in: rooms } } });
  const ids = reservations.map((r) => r.id);

  await prisma.payment.deleteMany({ where: { folio: { reservationId: { in: ids } } } });
  await prisma.folio.deleteMany({ where: { reservationId: { in: ids } } });
  await prisma.reservation.deleteMany({ where: { roomId: { in: rooms } } });
  await prisma.room.deleteMany({ where: { id: { in: rooms } } });
  await prisma.guest.deleteMany({ where: { phone: { startsWith: `+2519${tag}` } } });
  await prisma.$disconnect();
});

const body = (over: Record<string, unknown> = {}) => ({
  from: iso(from),
  to: iso(to),
  roomId: bigRoomId,
  adults: 2,
  children: 0,
  fullName: 'Online Guest',
  phone: `+2519${tag}1`,
  ...over,
});

describe('public availability', () => {
  it('needs both dates', async () => {
    const res = await request(app).get('/api/v1/public/availability');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a stay that starts in the past', async () => {
    const res = await request(app)
      .get('/api/v1/public/availability')
      .query({ from: '2020-01-01', to: '2020-01-05' });
    expect(res.status).toBe(400);
  });

  it('rejects a checkout before checkin', async () => {
    const res = await request(app)
      .get('/api/v1/public/availability')
      .query({ from: iso(to), to: iso(from) });
    expect(res.status).toBe(400);
  });

  it('prices each room for the whole stay', async () => {
    const res = await request(app)
      .get('/api/v1/public/availability')
      .query({ from: iso(from), to: iso(to), adults: 1 });

    expect(res.status).toBe(200);
    const room = res.body.data.rooms.find((r: { id: number }) => r.id === smallRoomId);
    expect(room).toBeTruthy();
    expect(room.nights).toBe(3);
    expect(Number(room.total)).toBe(3000);
  });

  it('hides rooms too small for the party', async () => {
    const res = await request(app)
      .get('/api/v1/public/availability')
      .query({ from: iso(from), to: iso(to), adults: 3 });

    const ids = res.body.data.rooms.map((r: { id: number }) => r.id);
    expect(ids).toContain(bigRoomId);
    expect(ids).not.toContain(smallRoomId);
  });
});

describe('creating a booking', () => {
  it('rejects a party bigger than the room', async () => {
    const res = await request(app)
      .post('/api/v1/public/bookings')
      .send(body({ roomId: smallRoomId, adults: 3 }));

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('OVER_CAPACITY');
  });

  it('rejects a missing phone', async () => {
    const res = await request(app)
      .post('/api/v1/public/bookings')
      .send(body({ phone: '' }));
    expect(res.status).toBe(400);
  });

  it('creates a pending reservation priced by the server', async () => {
    const res = await request(app).post('/api/v1/public/bookings').send(body());

    expect(res.status).toBe(201);
    expect(res.body.data.total).toBe('9000.00');
    expect(res.body.data.reference).toMatch(/^HMS-\d+-[0-9a-f]+$/);
    expect(res.body.data.checkoutUrl).toBeTruthy();

    const reservation = await prisma.reservation.findUnique({
      where: { id: res.body.data.reservationId },
    });
    expect(reservation?.status).toBe(ReservationStatus.PENDING);
    expect(reservation?.source).toBe('ONLINE');
  });

  it('refuses to double book the same nights for a different guest', async () => {
    const res = await request(app)
      .post('/api/v1/public/bookings')
      .send(body({ fullName: 'Second Guest', phone: `+2519${tag}2` }));

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('DOUBLE_BOOKING');
  });

  it('never trusts a price sent by the client', async () => {
    const res = await request(app)
      .post('/api/v1/public/bookings')
      .send(body({ roomId: smallRoomId, adults: 1, total: '1', totalAmount: '1' }));

    expect(res.status).toBe(201);
    expect(res.body.data.total).toBe('3000.00');
  });
});

describe('booking status and holds', () => {
  it('rejects a malformed reference', async () => {
    const res = await request(app).get('/api/v1/public/bookings/not-a-reference');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_REFERENCE');
  });

  it('404s for a reference pointing at nothing', async () => {
    const res = await request(app).get('/api/v1/public/bookings/HMS-99999999-abcd');
    expect(res.status).toBe(404);
  });

  it('expires an unpaid hold once it is older than the window', async () => {
    const created = await request(app)
      .post('/api/v1/public/bookings')
      .send(body({ roomId: smallRoomId, adults: 1, from: '2033-05-01', to: '2033-05-03' }));

    const id = created.body.data.reservationId;
    await prisma.reservation.update({
      where: { id },
      data: { createdAt: new Date('2020-01-01') },
    });

    const { expired } = await bookingService.expireUnpaidHolds();
    expect(expired).toBeGreaterThan(0);

    const after = await prisma.reservation.findUnique({ where: { id } });
    expect(after?.status).toBe(ReservationStatus.CANCELLED);
  });
});

describe('chapa webhook', () => {
  it('ignores a webhook with no reference', async () => {
    const res = await request(app).post('/api/v1/public/payments/chapa/webhook').send({});
    expect(res.status).toBe(400);
  });
});

describe('retrying a payment', () => {
  // Its own nights, so the holds these tests leave cannot starve the suites above.
  const rFrom = iso(new Date('2033-06-10'));
  const rTo = iso(new Date('2033-06-12'));

  const retry = (over = {}) =>
    request(app)
      .post('/api/v1/public/bookings')
      .send(
        body({
          from: rFrom,
          to: rTo,
          roomId: smallRoomId,
          adults: 1,
          phone: `+2519${tag}9`,
          ...over,
        }),
      );

  it('reuses the guest own hold rather than refusing the room they just held', async () => {
    const first = await retry();
    expect(first.status).toBe(201);

    const second = await retry();
    expect(second.status).toBe(201);
    expect(second.body.data.reservationId).toBe(first.body.data.reservationId);
  });

  it('releases the old hold when the guest picks a different room', async () => {
    const first = await retry();
    const second = await retry({ roomId: bigRoomId, adults: 2 });

    expect(second.status).toBe(201);
    expect(second.body.data.reservationId).not.toBe(first.body.data.reservationId);

    const abandoned = await prisma.reservation.findUnique({
      where: { id: first.body.data.reservationId },
    });
    expect(abandoned?.status).toBe(ReservationStatus.CANCELLED);
  });

  it('still refuses a room somebody else is holding', async () => {
    await retry({ roomId: bigRoomId, adults: 2 });

    const other = await request(app)
      .post('/api/v1/public/bookings')
      .send(
        body({
          from: rFrom,
          to: rTo,
          roomId: bigRoomId,
          adults: 2,
          phone: `+2519${tag}8`,
          fullName: 'Someone Else',
        }),
      );

    expect(other.status).toBe(409);
    expect(other.body.code).toBe('DOUBLE_BOOKING');
  });
});
