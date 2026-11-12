import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const roomNumber = `FO-${suffix}`;
const userEmail = `fo-${suffix}@example.com`;
const guestName = `FO-GUEST-${suffix}`;

let roomId: number;
let token: string;
let checkedInId: number;
let confirmedId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { firstName: 'F', lastName: 'O', email: userEmail, password: 'x', role: Role.FRONT_DESK },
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
    data: { fullName: guestName, phone: '123', idType: 'PASSPORT', idCode: `FO-${suffix}` },
  });

  const checkedIn = await prisma.reservation.create({
    data: {
      roomId,
      guestId: guest.id,
      createdById: user.id,
      checkIn: new Date('2028-06-01'),
      checkOut: new Date('2028-06-04'),
      adults: 1,
      source: 'WALK_IN',
      status: 'CHECKED_IN',
      checkedInAt: new Date(),
      totalAmount: '12000',
    },
  });
  checkedInId = checkedIn.id;
  await prisma.folio.create({
    data: {
      reservationId: checkedIn.id,
      status: 'OPEN',
      items: {
        create: { description: 'Room charge (3 nights)', amount: '12000', category: 'ROOM' },
      },
    },
  });

  const confirmed = await prisma.reservation.create({
    data: {
      roomId,
      guestId: guest.id,
      createdById: user.id,
      checkIn: new Date('2028-07-01'),
      checkOut: new Date('2028-07-03'),
      adults: 1,
      source: 'WALK_IN',
      status: 'CONFIRMED',
      totalAmount: '8000',
    },
  });
  confirmedId = confirmed.id;
});

afterAll(async () => {
  await prisma.folioItem.deleteMany({ where: { folio: { reservation: { roomId } } } });
  await prisma.folio.deleteMany({ where: { reservation: { roomId } } });
  await prisma.reservation.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.guest.deleteMany({ where: { fullName: guestName } });
  await prisma.user.deleteMany({ where: { email: userEmail } });
  await prisma.$disconnect();
});

describe('Folio endpoints', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get(`/api/v1/reservations/${checkedInId}/folio`);
    expect(res.status).toBe(401);
  });

  it('adds charges (with amount and with quantity x unitPrice) and updates the total (201)', async () => {
    const res = await request(app)
      .post(`/api/v1/reservations/${checkedInId}/folio/items`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [
          { description: 'Mini bar', category: 'MINIBAR', amount: 450 },
          { description: 'Breakfast x2', category: 'BREAKFAST', quantity: 2, unitPrice: 225 },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.items).toHaveLength(3);
    expect(res.body.data.total).toBe(12900);
    const breakfast = res.body.data.items.find(
      (i: { description: string }) => i.description === 'Breakfast x2',
    );
    expect(breakfast.quantity).toBe(2);
    expect(breakfast.unitPrice).toBe('225');
    expect(breakfast.amount).toBe('450');
    expect(breakfast.category).toBe('BREAKFAST');
  });

  it('rejects an item with neither amount nor quantity/unitPrice (400)', async () => {
    const res = await request(app)
      .post(`/api/v1/reservations/${checkedInId}/folio/items`)
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [{ description: 'Vague charge', category: 'OTHER' }] });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a ROOM category (reserved for the room charge) (400)', async () => {
    const res = await request(app)
      .post(`/api/v1/reservations/${checkedInId}/folio/items`)
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [{ description: 'Sneaky room', category: 'ROOM', amount: 100 }] });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('reads the folio with its items (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations/${checkedInId}/folio`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('OPEN');
    expect(res.body.data.items.length).toBeGreaterThanOrEqual(2);
  });

  it('rejects a charge when the reservation is not checked in (409)', async () => {
    const res = await request(app)
      .post(`/api/v1/reservations/${confirmedId}/folio/items`)
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [{ description: 'Late fee', amount: 100 }] });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INVALID_STATUS_TRANSITION');
  });

  it('returns 404 when the reservation has no folio', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations/${confirmedId}/folio`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('FOLIO_NOT_FOUND');
  });
});
