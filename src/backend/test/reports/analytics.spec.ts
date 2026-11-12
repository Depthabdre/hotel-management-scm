import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { signAccessToken } from '../../src/utils/jwt';

const suffix = Date.now();
const tag = `RPA-${suffix}`;
const userEmail = `rpa-${suffix}@example.com`;

const manager = signAccessToken({ sub: 1, role: Role.MANAGER });
const frontDesk = signAccessToken({ sub: 2, role: Role.FRONT_DESK });

// Far future, so only this suite's fixtures fall inside the window.
const FROM = '2039-03-07'; // a Monday
const TO = '2039-03-10';

let roomId: number;
let userId: number;

const get = (path: string, token = manager) =>
  request(app).get(`/api/v1/reports/${path}`).set('Authorization', `Bearer ${token}`);

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { firstName: 'R', lastName: 'A', email: userEmail, password: 'x', role: Role.MANAGER },
  });
  userId = user.id;

  const room = await prisma.room.create({
    data: { number: tag, floor: 1, roomTypeId: await roomTypeId('Deluxe'), active: true },
  });
  roomId = room.id;

  const guest = await prisma.guest.create({
    data: { fullName: tag, phone: '123', idType: 'PASSPORT', idCode: tag },
  });

  const mkReservation = async (source: 'WALK_IN' | 'ONLINE' | 'PHONE', checkedInAt?: Date) =>
    prisma.reservation.create({
      data: {
        roomId,
        guestId: guest.id,
        createdById: userId,
        checkIn: new Date('2039-03-07'),
        checkOut: new Date('2039-03-09'),
        adults: 1,
        source,
        status: 'CHECKED_OUT',
        totalAmount: '8000', // two nights, so 4000 a night
        checkedInAt,
        createdAt: new Date('2039-03-07T09:00:00Z'),
      },
    });

  const stay = await mkReservation('ONLINE', new Date('2039-03-07T14:00:00Z'));
  await mkReservation('ONLINE');
  await mkReservation('WALK_IN');

  const folio = await prisma.folio.create({ data: { reservationId: stay.id, status: 'CLOSED' } });
  const charge = (
    category: 'ROOM' | 'RESTAURANT' | 'LAUNDRY' | 'SPA' | 'PARKING',
    amount: string,
  ) =>
    prisma.folioItem.create({
      data: {
        folioId: folio.id,
        description: `${tag} ${category}`,
        amount,
        category,
        createdAt: new Date('2039-03-07T10:00:00Z'),
      },
    });

  await charge('ROOM', '8000');
  await charge('RESTAURANT', '1200');
  await charge('LAUNDRY', '400');
  await charge('SPA', '600');
  await charge('PARKING', '100');
});

afterAll(async () => {
  await prisma.folioItem.deleteMany({ where: { folio: { reservation: { roomId } } } });
  await prisma.folio.deleteMany({ where: { reservation: { roomId } } });
  await prisma.reservation.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { id: roomId } });
  await prisma.guest.deleteMany({ where: { fullName: tag } });
  await prisma.user.deleteMany({ where: { id: userId } });
  await prisma.$disconnect();
});

describe('GET /reports/reservations-by-source', () => {
  it('counts bookings per source with shares', async () => {
    const res = await get(`reservations-by-source?from=${FROM}&to=${TO}`);

    expect(res.status).toBe(200);
    expect(res.body.data.totalBookings).toBe(3);

    const online = res.body.data.sources.find((s: { source: string }) => s.source === 'ONLINE');
    expect(online).toMatchObject({ label: 'Online', count: 2, percentage: 66.7 });
  });

  it('lists every source even at zero, so the bars keep their rows', async () => {
    const res = await get(`reservations-by-source?from=${FROM}&to=${TO}`);

    const sources = res.body.data.sources.map((s: { source: string }) => s.source);
    expect(sources).toEqual(['WALK_IN', 'ONLINE', 'PHONE']);
    const phone = res.body.data.sources.find((s: { source: string }) => s.source === 'PHONE');
    expect(phone).toMatchObject({ count: 0, percentage: 0 });
  });

  it('forbids front desk', async () => {
    const res = await get(`reservations-by-source?from=${FROM}&to=${TO}`, frontDesk);
    expect(res.status).toBe(403);
  });

  it('requires authentication', async () => {
    const res = await request(app).get(
      `/api/v1/reports/reservations-by-source?from=${FROM}&to=${TO}`,
    );
    expect(res.status).toBe(401);
  });
});

describe('GET /reports/staff-status', () => {
  it('splits headcount between active and deactivated', async () => {
    const res = await get('staff-status');

    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.totalStaff).toBe(d.active + d.deactivated);
    expect(Math.round(d.activePercentage + d.deactivatedPercentage)).toBe(100);
  });
});

describe('GET /reports/room-status-distribution', () => {
  it('lists every status and the counts add up to the total', async () => {
    const res = await get('room-status-distribution');

    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.breakdown.map((b: { status: string }) => b.status)).toEqual([
      'AVAILABLE',
      'OCCUPIED',
      'CLEANING',
      'MAINTENANCE',
      'OUT_OF_ORDER',
    ]);

    const summed = d.breakdown.reduce((t: number, b: { count: number }) => t + b.count, 0);
    expect(summed).toBe(d.totalRooms);
    // Their example summed to 120 percent; these have to sum to 100.
    const pct = d.breakdown.reduce((t: number, b: { percentage: number }) => t + b.percentage, 0);
    expect(Math.round(pct)).toBe(100);
  });

  it('leaves deactivated rooms out', async () => {
    await prisma.room.update({ where: { id: roomId }, data: { active: false } });
    const res = await get('room-status-distribution');
    await prisma.room.update({ where: { id: roomId }, data: { active: true } });

    const after = res.body.data.totalRooms;
    const now = await get('room-status-distribution');
    expect(now.body.data.totalRooms).toBe(after + 1);
  });
});

describe('GET /reports/revenue-by-service', () => {
  it('groups folio charges into the five service lines', async () => {
    const res = await get(`revenue-by-service?from=${FROM}&to=${TO}&by=day`);

    expect(res.status).toBe(200);
    expect(res.body.data.services.map((s: { key: string }) => s.key)).toEqual([
      'roomAccommodation',
      'foodAndBeverage',
      'laundryService',
      'spaAndWellness',
      'others',
    ]);

    const day = res.body.data.data.find((d: { date: string }) => d.date === '2039-03-07');
    expect(day).toMatchObject({
      roomAccommodation: '8000.00',
      foodAndBeverage: '1200.00',
      laundryService: '400.00',
      spaAndWellness: '600.00',
      others: '100.00',
      total: '10300.00',
    });
  });

  it('zero fills quiet buckets so the lines stay continuous', async () => {
    const res = await get(`revenue-by-service?from=${FROM}&to=${TO}&by=day`);

    expect(res.body.data.data).toHaveLength(3);
    const quiet = res.body.data.data.find((d: { date: string }) => d.date === '2039-03-08');
    expect(quiet.total).toBe('0.00');
  });

  it('buckets a mid afternoon charge onto its day, not its timestamp', async () => {
    const res = await get(`revenue-by-service?from=${FROM}&to=${TO}&by=week`);

    expect(res.body.data.data).toHaveLength(1);
    expect(res.body.data.data[0].date).toBe('2039-03-07');
    expect(res.body.data.data[0].total).toBe('10300.00');
  });

  it('labels hourly buckets and still carries the date the charts plot on', async () => {
    const res = await get('revenue-by-service?from=2039-03-07&to=2039-03-08&by=hour');

    expect(res.status).toBe(200);
    expect(res.body.data.data).toHaveLength(24);

    const tenAm = res.body.data.data[10];
    expect(tenAm).toMatchObject({
      // The charts key their x axis off date, so hourly rows repeat it as a full timestamp.
      date: '2039-03-07T10:00:00.000Z',
      timestamp: '2039-03-07T10:00:00.000Z',
      label: '10 AM',
    });
    expect(tenAm.total).toBe('10300.00');
    expect(res.body.data.data[0].label).toBe('12 AM');
    expect(res.body.data.data[13].label).toBe('1 PM');
  });

  it('gives every bucket a date and a label whatever the granularity', async () => {
    for (const by of ['day', 'week', 'month']) {
      const res = await get(`revenue-by-service?from=${FROM}&to=${TO}&by=${by}`);
      expect(res.body.data.data.every((r: { date: string }) => Boolean(r.date))).toBe(true);
      expect(res.body.data.data.every((r: { label: string }) => Boolean(r.label))).toBe(true);
    }

    const daily = await get(`revenue-by-service?from=${FROM}&to=${TO}&by=day`);
    expect(daily.body.data.data[0].label).toBe('Mon 07');
    const monthly = await get(`revenue-by-service?from=${FROM}&to=${TO}&by=month`);
    expect(monthly.body.data.data[0].label).toBe('Mar 2039');
  });

  it('caps hourly to a short range', async () => {
    const res = await get('revenue-by-service?from=2039-03-01&to=2039-03-20&by=hour');

    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('by');
  });
});

describe('GET /reports/revpar-vs-adr', () => {
  it('reports ADR over rooms sold and RevPAR over rooms available', async () => {
    const res = await get(`revpar-vs-adr?from=${FROM}&to=${TO}&by=day`);

    expect(res.status).toBe(200);
    const day = res.body.data.find((d: { date: string }) => d.date === '2039-03-07');
    // Three stays on one room at 4000 a night, so the nightly rate is the ADR.
    expect(day.adr).toBe('4000.00');
    expect(Number(day.revPar)).toBeLessThanOrEqual(Number(day.adr) * 3);
  });

  it('gives every point a date and a label so the axis is never blank', async () => {
    const daily = await get(`revpar-vs-adr?from=${FROM}&to=${TO}&by=day`);
    expect(daily.body.data.every((p: { date: string }) => Boolean(p.date))).toBe(true);
    expect(daily.body.data.every((p: { label: string }) => Boolean(p.label))).toBe(true);

    const hourly = await get('revpar-vs-adr?from=2039-03-07&to=2039-03-08&by=hour');
    expect(hourly.body.data[9].date).toBe('2039-03-07T09:00:00.000Z');
  });

  it('builds the day up hour by hour from check-ins', async () => {
    const res = await get('revpar-vs-adr?from=2039-03-07&to=2039-03-08&by=hour');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(24);
    // The only checked-in stay arrives at 14:00, so nothing counts before then.
    expect(res.body.data[13]).toMatchObject({ label: '1 PM', adr: '0.00' });
    expect(res.body.data[14]).toMatchObject({ label: '2 PM', adr: '4000.00' });
  });
});

describe('GET /reports/housekeeping-completion', () => {
  it('reports the completion gauge figures', async () => {
    const res = await get(`housekeeping-completion?from=${FROM}&to=${TO}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ completed: 0, total: 0, completionRate: 0 });
    expect(typeof res.body.data.targetMet).toBe('boolean');
  });

  it('forbids front desk', async () => {
    const res = await get(`housekeeping-completion?from=${FROM}&to=${TO}`, frontDesk);
    expect(res.status).toBe(403);
  });
});

describe('GET /reports/guest-satisfaction', () => {
  it('reports no score rather than inventing one, since nothing collects reviews', async () => {
    const res = await get(`guest-satisfaction?from=${FROM}&to=${TO}`);

    expect(res.status).toBe(200);
    expect(res.body.data.overallScore).toBeNull();
    expect(res.body.data.totalReviews).toBe(0);
    expect(res.body.data.maxScore).toBe(5);
    expect(res.body.data.categories).toHaveLength(5);
    expect(res.body.data.categories.every((c: { score: null }) => c.score === null)).toBe(true);
  });
});
