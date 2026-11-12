import { PaymentMethod, ReservationSource, ReservationStatus, Role } from '@prisma/client';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import sendEmail from '../../src/providers/email.provider';
import { reservationService } from '../../src/services/reservation.service';

const mockSendEmail = sendEmail as jest.MockedFunction<typeof sendEmail>;

const suffix = Date.now();
const staffEmail = `ge-staff-${suffix}@example.com`;
const guestEmail = `ge-guest-${suffix}@example.com`;

let staffId: number;
let guestId: number;
let anonymousGuestId: number;
let roomId: number;

const checkIn = new Date('2031-04-10');
const checkOut = new Date('2031-04-13');

const createReservation = (source: ReservationSource, guest = guestId, offset = 0) =>
  reservationService.create(
    {
      roomId,
      guestId: guest,
      checkIn: new Date(checkIn.getTime() + offset * 86_400_000),
      checkOut: new Date(checkOut.getTime() + offset * 86_400_000),
      adults: 1,
      children: 0,
      source,
    },
    staffId,
  );

beforeAll(async () => {
  const staff = await prisma.user.create({
    data: {
      firstName: 'Mail',
      lastName: 'Staff',
      email: staffEmail,
      password: 'secret-hash',
      role: Role.FRONT_DESK,
    },
  });
  staffId = staff.id;

  const guest = await prisma.guest.create({
    data: { fullName: 'Email Guest', phone: `+2519${suffix}`.slice(0, 13), email: guestEmail },
  });
  guestId = guest.id;

  const anonymous = await prisma.guest.create({
    data: { fullName: 'No Email Guest', phone: `+2518${suffix}`.slice(0, 13) },
  });
  anonymousGuestId = anonymous.id;

  const room = await prisma.room.create({
    data: {
      number: `GE-${suffix}`,
      floor: 3,
      roomTypeId: await roomTypeId('Suite'),
      status: 'AVAILABLE',
      active: true,
    },
  });
  roomId = room.id;
});

afterAll(async () => {
  const reservations = await prisma.reservation.findMany({ where: { roomId } });
  const ids = reservations.map((r) => r.id);
  await prisma.payment.deleteMany({ where: { folio: { reservationId: { in: ids } } } });
  await prisma.folio.deleteMany({ where: { reservationId: { in: ids } } });
  await prisma.notification.deleteMany({ where: { userId: staffId } });
  await prisma.auditLog.deleteMany({ where: { userId: staffId } });
  await prisma.reservation.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { id: roomId } });
  await prisma.guest.deleteMany({ where: { id: { in: [guestId, anonymousGuestId] } } });
  await prisma.user.deleteMany({ where: { id: staffId } });
  await prisma.$disconnect();
});

beforeEach(() => {
  mockSendEmail.mockClear();
});

describe('guest booking emails', () => {
  it('emails the guest when a walk-in is created already confirmed', async () => {
    await createReservation(ReservationSource.WALK_IN);

    expect(mockSendEmail).toHaveBeenCalledTimes(1);
    const [to, subject, , html] = mockSendEmail.mock.calls[0];
    expect(to).toBe(guestEmail);
    expect(subject).toBe('Your Hillside Hotel booking is confirmed');
    expect(html).toContain('Email Guest');
  });

  it('does not email on a pending online booking', async () => {
    await createReservation(ReservationSource.ONLINE, guestId, 10);
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it('emails when a pending booking is confirmed', async () => {
    const reservation = await createReservation(ReservationSource.PHONE, guestId, 20);
    mockSendEmail.mockClear();

    await reservationService.updateStatus(
      reservation.id,
      { status: ReservationStatus.CONFIRMED },
      staffId,
    );

    expect(mockSendEmail).toHaveBeenCalledTimes(1);
    expect(mockSendEmail.mock.calls[0][1]).toBe('Your Hillside Hotel booking is confirmed');
  });

  it('emails when a prepayment confirms a pending booking', async () => {
    const reservation = await createReservation(ReservationSource.ONLINE, guestId, 30);
    mockSendEmail.mockClear();

    await reservationService.recordPrepayment(
      reservation.id,
      { amount: '100', method: PaymentMethod.CASH },
      staffId,
    );

    expect(mockSendEmail).toHaveBeenCalledTimes(1);
    expect(mockSendEmail.mock.calls[0][1]).toBe('Your Hillside Hotel booking is confirmed');
  });

  it('emails when a booking is cancelled', async () => {
    const reservation = await createReservation(ReservationSource.ONLINE, guestId, 40);
    mockSendEmail.mockClear();

    await reservationService.updateStatus(
      reservation.id,
      { status: ReservationStatus.CANCELLED },
      staffId,
    );

    expect(mockSendEmail).toHaveBeenCalledTimes(1);
    expect(mockSendEmail.mock.calls[0][1]).toBe('Your Hillside Hotel booking has been cancelled');
  });

  it('skips the send when the guest has no email on file', async () => {
    await createReservation(ReservationSource.WALK_IN, anonymousGuestId, 50);
    expect(mockSendEmail).not.toHaveBeenCalled();
  });
});
