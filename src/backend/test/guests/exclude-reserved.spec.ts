import { ReservationStatus, Role } from '@prisma/client';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { guestService } from '../../src/services/guest.service';

const suffix = Date.now();
const tag = `XR${suffix}`;
const staffEmail = `xr-staff-${suffix}@example.com`;

let staffId: number;
let roomId: number;
let freeGuestId: number;
let stayingGuestId: number;
let futureGuestId: number;

// Far-future, isolated dates keep this independent of other suites.
const stayFrom = new Date('2032-06-10');
const stayTo = new Date('2032-06-14');
const futureFrom = new Date('2032-09-10');
const futureTo = new Date('2032-09-14');

const makeGuest = (name: string) =>
  prisma.guest.create({
    data: { fullName: `${tag} ${name}`, phone: `+2519${suffix}`.slice(0, 13) },
  });

const book = (guestId: number, checkIn: Date, checkOut: Date, status: ReservationStatus) =>
  prisma.reservation.create({
    data: { roomId, guestId, createdById: staffId, checkIn, checkOut, status, totalAmount: 1000 },
  });

beforeAll(async () => {
  const staff = await prisma.user.create({
    data: {
      firstName: 'Ex',
      lastName: 'Res',
      email: staffEmail,
      password: 'secret-hash',
      role: Role.FRONT_DESK,
    },
  });
  staffId = staff.id;

  const room = await prisma.room.create({
    data: {
      number: `${tag}-1`,
      floor: 1,
      roomTypeId: await roomTypeId('Single'),
      status: 'AVAILABLE',
      active: true,
    },
  });
  roomId = room.id;

  freeGuestId = (await makeGuest('Free')).id;
  stayingGuestId = (await makeGuest('Staying')).id;
  futureGuestId = (await makeGuest('Future')).id;

  await book(stayingGuestId, stayFrom, stayTo, ReservationStatus.CONFIRMED);
  await book(futureGuestId, futureFrom, futureTo, ReservationStatus.CONFIRMED);
});

afterAll(async () => {
  await prisma.reservation.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { id: roomId } });
  await prisma.guest.deleteMany({
    where: { id: { in: [freeGuestId, stayingGuestId, futureGuestId] } },
  });
  await prisma.auditLog.deleteMany({ where: { userId: staffId } });
  await prisma.user.deleteMany({ where: { id: staffId } });
  await prisma.$disconnect();
});

const ids = async (query: Record<string, unknown>) => {
  const { data } = await guestService.findAll({
    search: tag,
    page: 1,
    limit: 10,
    excludeReserved: false,
    ...query,
  } as Parameters<typeof guestService.findAll>[0]);
  return data.map((g) => g.id).sort();
};

describe('guest search excluding reserved guests', () => {
  it('returns every guest when the filter is off', async () => {
    expect(await ids({})).toEqual([freeGuestId, stayingGuestId, futureGuestId].sort());
  });

  it('hides every guest holding a stay when no dates are given', async () => {
    expect(await ids({ excludeReserved: true })).toEqual([freeGuestId]);
  });

  it('hides only guests booked across the requested nights', async () => {
    const result = await ids({ excludeReserved: true, from: stayFrom, to: stayTo });
    expect(result).toEqual([freeGuestId, futureGuestId].sort());
  });

  it('keeps a guest whose stay ends before the requested window', async () => {
    const result = await ids({
      excludeReserved: true,
      from: new Date('2032-07-01'),
      to: new Date('2032-07-05'),
    });
    expect(result).toEqual([freeGuestId, stayingGuestId, futureGuestId].sort());
  });

  it('ignores cancelled and checked-out stays', async () => {
    await prisma.reservation.updateMany({
      where: { guestId: stayingGuestId },
      data: { status: ReservationStatus.CANCELLED },
    });

    expect(await ids({ excludeReserved: true })).toEqual([freeGuestId, stayingGuestId].sort());

    await prisma.reservation.updateMany({
      where: { guestId: stayingGuestId },
      data: { status: ReservationStatus.CONFIRMED },
    });
  });
});
