import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `CI-${suffix}`;
const userEmail = `ci-${suffix}@example.com`;
const guestName = `CI-GUEST-${suffix}`;
const housekeepingToken = signAccessToken({ sub: 999, role: Role.HOUSE_KEEPING });

let roomId: number;
let token: string;
let confirmedId: number;
let pendingId: number;
let secondConfirmedId: number;
let noIdReservationId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { firstName: 'C', lastName: 'I', email: userEmail, password: 'x', role: Role.FRONT_DESK },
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
    data: {
      fullName: guestName,
      phone: '123',
      idType: 'PASSPORT',
      idCode: `CI-${suffix}`,
      idUrl: 'https://res.cloudinary.com/demo/id.jpg',
    },
  });

  const confirmed = await prisma.reservation.create({
    data: {
      roomId,
      guestId: guest.id,
      createdById: user.id,
      checkIn: new Date('2028-06-01'),
      checkOut: new Date('2028-06-04'),
      adults: 1,
      source: 'WALK_IN',
      status: 'CONFIRMED',
      totalAmount: '12000',
    },
  });
  confirmedId = confirmed.id;

  const secondConfirmed = await prisma.reservation.create({
    data: {
      roomId,
      guestId: guest.id,
      createdById: user.id,
      checkIn: new Date('2028-09-01'),
      checkOut: new Date('2028-09-03'),
      adults: 1,
      source: 'WALK_IN',
      status: 'CONFIRMED',
      totalAmount: '8000',
    },
  });
  secondConfirmedId = secondConfirmed.id;

  const pending = await prisma.reservation.create({
    data: {
      roomId,
      guestId: guest.id,
      createdById: user.id,
      checkIn: new Date('2028-07-01'),
      checkOut: new Date('2028-07-03'),
      adults: 1,
      source: 'WALK_IN',
      status: 'PENDING',
      totalAmount: '8000',
    },
  });
  pendingId = pending.id;

  const noIdGuest = await prisma.guest.create({
    data: { fullName: `${guestName}-NOID`, phone: '124' },
  });
  const noIdReservation = await prisma.reservation.create({
    data: {
      roomId,
      guestId: noIdGuest.id,
      createdById: user.id,
      checkIn: new Date('2028-11-01'),
      checkOut: new Date('2028-11-03'),
      adults: 1,
      source: 'WALK_IN',
      status: 'CONFIRMED',
      totalAmount: '8000',
    },
  });
  noIdReservationId = noIdReservation.id;
});

afterAll(async () => {
  await prisma.folioItem.deleteMany({ where: { folio: { reservation: { roomId } } } });
  await prisma.folio.deleteMany({ where: { reservation: { roomId } } });
  await prisma.reservation.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.guest.deleteMany({ where: { fullName: { startsWith: guestName } } });
  await prisma.user.deleteMany({ where: { email: userEmail } });
  await prisma.$disconnect();
});

describe('POST /api/v1/reservations/:id/check-in', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).post(`/api/v1/reservations/${confirmedId}/check-in`);
    expect(res.status).toBe(401);
  });

  it('forbids a non-booking role (403)', async () => {
    const res = await request(app)
      .post(`/api/v1/reservations/${confirmedId}/check-in`)
      .set('Authorization', `Bearer ${housekeepingToken}`);
    expect(res.status).toBe(403);
  });

  it('returns 404 for a missing reservation', async () => {
    const res = await request(app)
      .post('/api/v1/reservations/99999999/check-in')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('RESERVATION_NOT_FOUND');
  });

  it('rejects checking in a PENDING reservation (409)', async () => {
    const res = await request(app)
      .post(`/api/v1/reservations/${pendingId}/check-in`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INVALID_STATUS_TRANSITION');
  });

  it('rejects check-in when the guest has no ID on file (400 ID_REQUIRED)', async () => {
    const res = await request(app)
      .post(`/api/v1/reservations/${noIdReservationId}/check-in`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('ID_REQUIRED');
  });

  it('checks in a CONFIRMED reservation and opens the folio (200)', async () => {
    const res = await request(app)
      .post(`/api/v1/reservations/${confirmedId}/check-in`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('CHECKED_IN');
    expect(res.body.data.checkedInAt).toBeTruthy();

    // folio embedded, OPEN, with a single ROOM line for the stay total
    expect(res.body.data.folio.status).toBe('OPEN');
    expect(res.body.data.folio.items).toHaveLength(1);
    expect(res.body.data.folio.items[0].category).toBe('ROOM');

    // side effects in the DB
    const room = await prisma.room.findUnique({ where: { id: roomId } });
    expect(room?.status).toBe('OCCUPIED');
    const folio = await prisma.folio.findUnique({ where: { reservationId: confirmedId } });
    expect(folio?.status).toBe('OPEN');
  });

  it('rejects check-in when the room is already occupied by another stay (409)', async () => {
    const res = await request(app)
      .post(`/api/v1/reservations/${secondConfirmedId}/check-in`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ROOM_NOT_AVAILABLE');

    const stillConfirmed = await prisma.reservation.findUnique({
      where: { id: secondConfirmedId },
    });
    expect(stillConfirmed?.status).toBe('CONFIRMED');
  });

  it('rejects checking in an already CHECKED_IN reservation (409)', async () => {
    const res = await request(app)
      .post(`/api/v1/reservations/${confirmedId}/check-in`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INVALID_STATUS_TRANSITION');
  });
});
