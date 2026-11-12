import crypto from 'crypto';
import {
  NotificationType,
  PaymentMethod,
  Prisma,
  ReservationSource,
  ReservationStatus,
  Role,
} from '@prisma/client';
import { prisma } from '../prisma/client';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { ApiError } from '../utils/api-error';
import { roomService } from './room.service';
import { reservationService, BLOCKING_STATUSES } from './reservation.service';
import { notificationService } from './notification.service';
import { auditService, AuditAction, AuditEntity } from './audit.service';
import { chapaProvider } from '../providers/chapa.provider';
import { telegramPayments, toMinorUnits } from '../providers/telegram-payments.provider';
import { verifyInitData } from '../utils/telegram-init-data';
import { CreateBookingInput, PublicAvailabilityQuery } from '../validators/booking.validators';

const SYSTEM_EMAIL = 'system@hotel.local';

// Online bookings have no staff author, so the audit trail points at a dedicated account.
async function systemUserId() {
  const existing = await prisma.user.findUnique({ where: { email: SYSTEM_EMAIL } });
  if (existing) return existing.id;

  const created = await prisma.user.create({
    data: {
      firstName: 'Online',
      lastName: 'Booking',
      email: SYSTEM_EMAIL,
      password: crypto.randomBytes(32).toString('hex'),
      role: Role.ADMIN,
      active: false,
      mustChangePassword: false,
    },
  });
  logger.info('Created the system account used for online bookings');
  return created.id;
}

const reference = (reservationId: number) =>
  `HMS-${reservationId}-${crypto.randomBytes(4).toString('hex')}`;

const reservationIdFrom = (txRef: string) => {
  const id = Number(txRef.split('-')[1]);
  return Number.isInteger(id) && id > 0 ? id : null;
};

export const bookingService = {
  async availability(query: PublicAvailabilityQuery) {
    const { from, to, roomTypeId, adults, children } = query;
    const guests = adults + children;

    const rooms = await prisma.room.findMany({
      where: {
        active: true,
        // A deactivated type is not bookable.
        type: {
          active: true,
          capacity: { gte: guests },
          ...(roomTypeId ? { id: roomTypeId } : {}),
        },
        reservations: {
          none: {
            status: { in: BLOCKING_STATUSES },
            checkIn: { lt: to },
            checkOut: { gt: from },
          },
        },
      },
      include: { type: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } } },
      orderBy: { type: { basePrice: 'asc' } },
      take: 20,
    });

    const priced = await Promise.all(
      rooms.map(async (room) => {
        const quote = await roomService.priceForStay(room.id, from, to);
        return {
          id: room.id,
          number: room.number,
          type: {
            id: room.type.id,
            name: room.type.name,
            code: room.type.code,
            capacity: room.type.capacity,
            amenities: room.type.amenities,
            description: room.type.description,
            coverImage: room.type.images[0]?.url ?? null,
          },
          nights: quote.nights,
          total: quote.total,
        };
      }),
    );

    return { from: query.from, to: query.to, guests, rooms: priced };
  },

  // telegramUserId comes straight from the chat flow, which has no initData to verify.
  async create(input: CreateBookingInput, options: { telegramUserId?: string } = {}) {
    const { telegramUserId } = options;
    const room = await roomService.findById(input.roomId);
    if (!room.active) throw new ApiError(404, 'Room not found', 'ROOM_NOT_FOUND');

    if (input.adults + input.children > room.type.capacity)
      throw new ApiError(400, 'Party exceeds room capacity', 'OVER_CAPACITY');

    const telegram = telegramUserId
      ? { id: telegramUserId }
      : input.initData
        ? verifyInitData(input.initData)
        : null;
    const { total } = await roomService.priceForStay(input.roomId, input.from, input.to);
    const createdById = await systemUserId();

    const guest = await this.upsertGuest(input, telegram?.id);

    // Without this an abandoned payment holds the room, and every retry burns another one.
    const ownHolds = await prisma.reservation.findMany({
      where: {
        guestId: guest.id,
        source: ReservationSource.ONLINE,
        status: ReservationStatus.PENDING,
        checkIn: { lt: input.to },
        checkOut: { gt: input.from },
      },
    });

    const reusable = ownHolds.find(
      (r) =>
        r.roomId === input.roomId &&
        r.checkIn.getTime() === input.from.getTime() &&
        r.checkOut.getTime() === input.to.getTime(),
    );

    const stale = ownHolds.filter((r) => r.id !== reusable?.id).map((r) => r.id);
    if (stale.length)
      await prisma.reservation.updateMany({
        where: { id: { in: stale } },
        data: { status: ReservationStatus.CANCELLED },
      });

    // Their own holds are gone by now, so anything left belongs to someone else.
    await reservationService.assertRoomAvailable(input.roomId, input.from, input.to, reusable?.id);

    const reservation = reusable
      ? await prisma.reservation.update({
          where: { id: reusable.id },
          data: {
            adults: input.adults,
            children: input.children,
            totalAmount: total,
            notes: input.notes,
          },
        })
      : await prisma.reservation.create({
          data: {
            roomId: input.roomId,
            guestId: guest.id,
            createdById,
            checkIn: input.from,
            checkOut: input.to,
            adults: input.adults,
            children: input.children,
            source: ReservationSource.ONLINE,
            status: ReservationStatus.PENDING,
            totalAmount: total,
            notes: input.notes,
          },
        });

    const txRef = reference(reservation.id);
    const amount = new Prisma.Decimal(total).toFixed(2);
    const nights = Math.round((input.to.getTime() - input.from.getTime()) / (1000 * 60 * 60 * 24));

    // Default to whichever the caller can complete: a Mini App guest has an account to charge.
    const rail =
      input.paymentMethod ?? (telegram && telegramPayments.enabled() ? 'telegram' : 'chapa');

    let checkoutUrl: string | null = null;
    let invoiceLink: string | null = null;
    let stub = false;

    if (rail === 'telegram') {
      if (!telegramPayments.enabled())
        throw new ApiError(503, 'Telegram payments are not configured', 'PAYMENTS_UNAVAILABLE');

      invoiceLink = await telegramPayments.createInvoiceLink({
        title: `Room ${room.number}`,
        description: `${room.type.name}, ${nights} night(s), ${input.from
          .toISOString()
          .slice(0, 10)} to ${input.to.toISOString().slice(0, 10)}`,
        payload: txRef,
        amount,
      });
    } else {
      const [firstName, ...rest] = guest.fullName.split(' ');
      const checkout = await chapaProvider.initialize({
        txRef,
        amount,
        email: guest.email,
        firstName,
        lastName: rest.join(' ') || firstName,
        phone: guest.phone,
      });
      checkoutUrl = checkout.checkoutUrl;
      stub = checkout.stub;
    }

    await auditService.record({
      userId: createdById,
      action: AuditAction.CREATE,
      entity: AuditEntity.RESERVATION,
      entityId: reservation.id,
      summary: `Online booking ${reservation.id} created for ${guest.fullName}`,
      after: { roomId: room.id, guestId: guest.id, status: reservation.status },
    });

    if (!reusable)
      await this.alertStaffOfPendingBooking(reservation.id, guest.fullName, room.number, amount);

    return {
      reservationId: reservation.id,
      reference: txRef,
      room: { number: room.number, type: room.type.name },
      checkIn: input.from.toISOString().slice(0, 10),
      checkOut: input.to.toISOString().slice(0, 10),
      total: amount,
      currency: 'ETB',
      paymentMethod: rail,
      invoiceLink,
      checkoutUrl,
      paymentStub: stub,
    };
  },

  // Front desk should see a booking arriving, not only once it is paid.
  async alertStaffOfPendingBooking(id: number, guest: string, room: string, amount: string) {
    await notificationService.notify({
      type: NotificationType.RESERVATION_CREATED,
      title: `New online booking for room ${room}`,
      body: `${guest} is booking room ${room} for ${amount} ETB and has not paid yet`,
      link: `/reservations/${id}`,
      entity: AuditEntity.RESERVATION,
      entityId: id,
      actorId: null,
    });
  },

  async guestByTelegram(telegramUserId: string) {
    return prisma.guest.findUnique({ where: { telegramUserId } });
  },

  async bookingsForTelegram(telegramUserId: string) {
    const guest = await prisma.guest.findUnique({ where: { telegramUserId } });
    if (!guest) return [];

    return prisma.reservation.findMany({
      where: {
        guestId: guest.id,
        status: { notIn: [ReservationStatus.CANCELLED, ReservationStatus.NO_SHOW] },
      },
      include: { room: { include: { type: true } } },
      orderBy: { checkIn: 'asc' },
      take: 10,
    });
  },

  async roomTypesOnOffer() {
    return prisma.roomType.findMany({
      where: { active: true, rooms: { some: { active: true } } },
      orderBy: { basePrice: 'asc' },
    });
  },

  async upsertGuest(input: CreateBookingInput, telegramUserId?: string) {
    const existing = telegramUserId
      ? await prisma.guest.findUnique({ where: { telegramUserId } })
      : await prisma.guest.findFirst({ where: { phone: input.phone } });

    if (existing)
      return prisma.guest.update({
        where: { id: existing.id },
        data: {
          fullName: input.fullName,
          phone: input.phone,
          email: input.email ?? existing.email,
          telegramUserId: telegramUserId ?? existing.telegramUserId,
        },
      });

    return prisma.guest.create({
      data: {
        fullName: input.fullName,
        phone: input.phone,
        email: input.email,
        telegramUserId,
      },
    });
  },

  // Chapa is asked whether the money moved. The caller is never trusted for that.
  async settle(txRef: string) {
    const reservationId = reservationIdFrom(txRef);
    if (!reservationId) throw new ApiError(400, 'Unrecognised reference', 'INVALID_REFERENCE');

    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: { room: true, guest: true },
    });
    if (!reservation) throw new ApiError(404, 'Reservation not found', 'RESERVATION_NOT_FOUND');

    if (reservation.status !== ReservationStatus.PENDING)
      return { status: reservation.status, alreadySettled: true };

    const { paid } = await chapaProvider.verify(txRef);
    if (!paid) return { status: reservation.status, alreadySettled: false };

    return this.confirm(txRef, PaymentMethod.CHAPA, txRef);
  },

  // Answered inside Telegram's ten second window, so it only asks what would make taking the
  // money wrong: still ours to sell, and still the amount we quoted.
  async checkStillPayable(payload: string, minorUnits: number) {
    const reservationId = reservationIdFrom(payload);
    if (!reservationId) return { ok: false, reason: 'We do not recognise that booking' };

    const reservation = await prisma.reservation.findUnique({ where: { id: reservationId } });
    if (!reservation) return { ok: false, reason: 'That booking no longer exists' };

    if (reservation.status === ReservationStatus.CANCELLED)
      return { ok: false, reason: 'That booking expired before payment. Please book again' };

    if (reservation.status !== ReservationStatus.PENDING)
      return { ok: false, reason: 'That booking has already been paid for' };

    if (toMinorUnits(reservation.totalAmount.toFixed(2)) !== minorUnits)
      return { ok: false, reason: 'The price changed. Please start the booking again' };

    return { ok: true as const, reason: undefined };
  },

  // Telegram has already taken the money, so there is no provider to verify with.
  async settleTelegramPayment(payload: string, chargeId: string) {
    const reservationId = reservationIdFrom(payload);
    if (!reservationId) throw new ApiError(400, 'Unrecognised reference', 'INVALID_REFERENCE');

    const reservation = await prisma.reservation.findUnique({ where: { id: reservationId } });
    if (!reservation) throw new ApiError(404, 'Reservation not found', 'RESERVATION_NOT_FOUND');

    if (reservation.status !== ReservationStatus.PENDING)
      return { status: reservation.status, alreadySettled: true };

    return this.confirm(payload, PaymentMethod.TELEGRAM, chargeId);
  },

  // Everything that must happen exactly once when a booking is paid for.
  async confirm(txRef: string, method: PaymentMethod, paymentReference: string) {
    const reservationId = reservationIdFrom(txRef)!;

    const reservation = await prisma.reservation.findUniqueOrThrow({
      where: { id: reservationId },
    });

    const settled = await prisma.$transaction(async (tx) => {
      const folio = await tx.folio.upsert({
        where: { reservationId },
        create: { reservationId },
        update: {},
      });

      // A retried webhook must not charge the folio twice.
      const already = await tx.payment.findFirst({ where: { reference: paymentReference } });
      if (!already)
        await tx.payment.create({
          data: {
            folioId: folio.id,
            amount: reservation.totalAmount,
            method,
            reference: paymentReference,
            recordedById: reservation.createdById,
          },
        });

      return tx.reservation.update({
        where: { id: reservationId },
        data: { status: ReservationStatus.CONFIRMED },
        include: { room: true, guest: true },
      });
    });

    await auditService.record({
      userId: reservation.createdById,
      action: AuditAction.STATUS_CHANGE,
      entity: AuditEntity.RESERVATION,
      entityId: reservationId,
      summary: `Online booking ${reservationId} confirmed by ${method} payment ${paymentReference}`,
      before: { status: ReservationStatus.PENDING },
      after: { status: ReservationStatus.CONFIRMED },
    });

    await notificationService.notify({
      type: NotificationType.RESERVATION_CREATED,
      title: `Online booking paid for room ${settled.room.number}`,
      body: `${settled.guest.fullName} paid ${settled.totalAmount.toFixed(2)} ETB online`,
      link: `/reservations/${reservationId}`,
      entity: AuditEntity.RESERVATION,
      entityId: reservationId,
      actorId: null,
    });

    await this.tellGuestTheyAreBooked(settled).catch((e) =>
      logger.error('Guest confirmation message failed', e),
    );

    return { status: settled.status, alreadySettled: false };
  },

  // The return page can be closed; the chat message is the receipt that stays.
  async tellGuestTheyAreBooked(reservation: {
    id: number;
    checkIn: Date;
    checkOut: Date;
    totalAmount: Prisma.Decimal;
    room: { number: string };
    guest: { fullName: string; telegramUserId: string | null };
  }) {
    const chatId = reservation.guest.telegramUserId;
    if (!chatId) return;

    const e = telegramPayments.escape;
    const text = [
      `<b>Booking confirmed</b>`,
      ``,
      `Room ${e(reservation.room.number)}`,
      `${reservation.checkIn.toISOString().slice(0, 10)} to ${reservation.checkOut
        .toISOString()
        .slice(0, 10)}`,
      `Paid ${reservation.totalAmount.toFixed(2)} ETB`,
      ``,
      `Reference #${reservation.id}. Show this at the front desk.`,
    ].join('\n');

    await telegramPayments.sendMessage(chatId, text);
  },

  async status(txRef: string) {
    const reservationId = reservationIdFrom(txRef);
    if (!reservationId) throw new ApiError(400, 'Unrecognised reference', 'INVALID_REFERENCE');

    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: { room: true, guest: true },
    });
    if (!reservation) throw new ApiError(404, 'Reservation not found', 'RESERVATION_NOT_FOUND');

    return {
      reference: txRef,
      status: reservation.status,
      guest: reservation.guest.fullName,
      room: reservation.room.number,
      checkIn: reservation.checkIn.toISOString().slice(0, 10),
      checkOut: reservation.checkOut.toISOString().slice(0, 10),
      total: reservation.totalAmount.toFixed(2),
    };
  },

  // Frees rooms held by unpaid bookings so they do not block real ones.
  async expireUnpaidHolds(now = new Date()) {
    const cutoff = new Date(now.getTime() - env.BOOKING_HOLD_MINUTES * 60 * 1000);

    const { count } = await prisma.reservation.updateMany({
      where: {
        source: ReservationSource.ONLINE,
        status: ReservationStatus.PENDING,
        createdAt: { lt: cutoff },
      },
      data: { status: ReservationStatus.CANCELLED },
    });

    return { expired: count };
  },
};
