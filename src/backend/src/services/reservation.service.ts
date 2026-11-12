import {
  FolioCategory,
  FolioStatus,
  HouseKeepingStatus,
  HouseKeepingType,
  Prisma,
  NotificationType,
  ReservationSource,
  ReservationStatus,
  RoomStatus,
} from '@prisma/client';
import { prisma } from '../prisma/client';
import { ApiError } from '../utils/api-error';
import { roomService } from './room.service';
import {
  AddFolioItemsInput,
  CreateReservationInput,
  ExtendReservationInput,
  ListReservationsQuery,
  PrepaymentInput,
  UpdateReservationInput,
  UpdateReservationStatusInput,
} from '../validators/reservation.validators';
import { nightsBetween } from '../serializers/reservation.serializer';
import { notFoundError } from '../utils/errors';
import { emitRoomStatus, emitTaskCreated } from '../sockets/emit';
import { auditService, AuditAction, AuditEntity, diffFields } from './audit.service';
import { notificationService } from './notification.service';
import { guestEmailService } from './guest-email.service';

// Grace after check-in date before an un-arrived booking is swept (env-overridable for ops).
const NO_SHOW_GRACE_HOURS = Number(process.env.NO_SHOW_GRACE_HOURS ?? 24);

// Statuses that hold a room or a guest. Shared so availability checks cannot drift apart.
export const BLOCKING_STATUSES: ReservationStatus[] = [
  ReservationStatus.PENDING,
  ReservationStatus.CONFIRMED,
  ReservationStatus.CHECKED_IN,
];

const ALLOWED_TRANSITIONS: Record<ReservationStatus, ReservationStatus[]> = {
  [ReservationStatus.PENDING]: [
    ReservationStatus.CONFIRMED,
    ReservationStatus.CANCELLED,
    ReservationStatus.NO_SHOW,
  ],
  [ReservationStatus.CONFIRMED]: [ReservationStatus.CANCELLED, ReservationStatus.NO_SHOW],
  [ReservationStatus.CHECKED_IN]: [],
  [ReservationStatus.CHECKED_OUT]: [],
  [ReservationStatus.CANCELLED]: [],
  [ReservationStatus.NO_SHOW]: [],
};

export const reservationService = {
  async assertRoomAvailable(roomId: number, checkIn: Date, checkOut: Date, excludeId?: number) {
    const clash = await prisma.reservation.count({
      where: {
        roomId,
        status: { in: BLOCKING_STATUSES },
        checkIn: { lt: checkOut },
        checkOut: { gt: checkIn },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
    if (clash) throw new ApiError(409, 'Room is already booked for these dates', 'DOUBLE_BOOKING');
  },

  async create(input: CreateReservationInput, createdById: number) {
    const room = await roomService.findById(input.roomId);

    const guest = await prisma.guest.findUnique({ where: { id: input.guestId } });
    if (!guest) throw notFoundError('Guest');

    if (input.adults + input.children > room.type.capacity)
      throw new ApiError(400, 'Party exceeds room capacity', 'OVER_CAPACITY');

    await this.assertRoomAvailable(input.roomId, input.checkIn, input.checkOut);

    const { total } = await roomService.priceForStay(input.roomId, input.checkIn, input.checkOut);

    const reservation = await prisma.reservation.create({
      data: {
        ...input,
        createdById,
        totalAmount: total,
        status:
          input.source === ReservationSource.WALK_IN
            ? ReservationStatus.CONFIRMED
            : ReservationStatus.PENDING,
      },
    });

    await auditService.record({
      userId: createdById,
      action: AuditAction.CREATE,
      entity: AuditEntity.RESERVATION,
      entityId: reservation.id,
      summary: `Reservation ${reservation.id} created`,
      after: {
        roomId: reservation.roomId,
        guestId: reservation.guestId,
        status: reservation.status,
      },
    });

    // Walk-ins are created by the clerk at the desk, so they need no announcement.
    if (reservation.source !== ReservationSource.WALK_IN) {
      await notificationService.notify({
        type: NotificationType.RESERVATION_CREATED,
        title: `New ${reservation.source.toLowerCase()} booking for room ${room.number}`,
        body: `${guest.fullName} booked room ${room.number}`,
        link: `/reservations/${reservation.id}`,
        entity: AuditEntity.RESERVATION,
        entityId: reservation.id,
        actorId: createdById,
      });
    }

    // Walk-ins are created CONFIRMED, so the guest is owed a confirmation right away.
    if (reservation.status === ReservationStatus.CONFIRMED)
      guestEmailService.bookingConfirmed({ ...reservation, room, guest });

    return reservation;
  },

  async findAll(query: ListReservationsQuery) {
    const { page, limit, from, to, status, source, roomId, guestId, hasUnbilledItems, search } =
      query;

    const where: Prisma.ReservationWhereInput = {
      ...(status?.length ? { status: { in: status } } : {}),
      ...(source ? { source } : {}),
      ...(roomId ? { roomId } : {}),
      ...(guestId ? { guestId } : {}),
      ...(from ? { checkOut: { gt: from } } : {}),
      ...(to ? { checkIn: { lt: to } } : {}),
      ...(hasUnbilledItems ? { folio: { items: { some: { invoiceId: null } } } } : {}),
      ...(search
        ? {
            OR: [
              { room: { number: { contains: search, mode: 'insensitive' } } },
              { guest: { fullName: { contains: search, mode: 'insensitive' } } },
              { guest: { phone: { contains: search, mode: 'insensitive' } } },
              { guest: { email: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const skip = (page - 1) * limit;
    const total = await prisma.reservation.count({ where });

    if (hasUnbilledItems) {
      const rows = await prisma.reservation.findMany({
        where,
        include: {
          room: { include: { type: true } },
          guest: true,
          createdBy: true,
          folio: { include: { items: { where: { invoiceId: null } } } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      });

      const data = rows.map(({ folio, ...rest }) => {
        const items = folio ? folio.items : [];
        return {
          ...rest,
          folioSummary: {
            unbilledTotal: items
              .reduce((sum, item) => sum.add(item.amount), new Prisma.Decimal(0))
              .toString(),
            unbilledItems: items.map((item) => ({
              id: item.id,
              description: item.description,
              amount: item.amount.toString(),
              category: item.category,
            })),
          },
        };
      });

      return { data, meta: { page, limit, total } };
    }

    const data = await prisma.reservation.findMany({
      where,
      include: { room: { include: { type: true } }, guest: true, createdBy: true },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    return { data, meta: { page, limit, total } };
  },

  async findById(id: number) {
    const reservation = await prisma.reservation.findUnique({
      where: { id },
      include: { room: { include: { type: true } }, guest: true, createdBy: true },
    });

    if (!reservation) throw notFoundError('Reservation');
    return reservation;
  },

  async update(id: number, input: UpdateReservationInput, userId: number) {
    const existing = await this.findById(id);

    if (
      existing.status !== ReservationStatus.PENDING &&
      existing.status !== ReservationStatus.CONFIRMED
    ) {
      throw new ApiError(
        409,
        `Cannot modify a ${existing.status} reservation`,
        'INVALID_STATUS_TRANSITION',
      );
    }

    if (
      existing.status === ReservationStatus.CONFIRMED &&
      input.checkIn !== undefined &&
      input.checkIn.getTime() !== existing.checkIn.getTime()
    ) {
      throw new ApiError(400, 'Check-in date cannot change after confirmation', 'CHECKIN_LOCKED');
    }

    const roomId = input.roomId ?? existing.roomId;
    const checkIn = input.checkIn ?? existing.checkIn;
    const checkOut = input.checkOut ?? existing.checkOut;
    const adults = input.adults ?? existing.adults;
    const children = input.children ?? existing.children;

    if (checkOut <= checkIn)
      throw new ApiError(400, 'checkOut must be after checkIn', 'VALIDATION_ERROR');

    const room = await roomService.findById(roomId);
    if (adults + children > room.type.capacity)
      throw new ApiError(400, 'Party exceeds room capacity', 'OVER_CAPACITY');

    const dateOrRoomChanged =
      input.roomId !== undefined || input.checkIn !== undefined || input.checkOut !== undefined;

    const data: Prisma.ReservationUncheckedUpdateInput = { ...input };
    if (dateOrRoomChanged) {
      await this.assertRoomAvailable(roomId, checkIn, checkOut, id); // exclude self
      const { total } = await roomService.priceForStay(roomId, checkIn, checkOut);
      data.totalAmount = total;
    }

    const updated = await prisma.reservation.update({
      where: { id },
      include: { room: { include: { type: true } }, guest: true, createdBy: true },
      data,
    });

    const changes = diffFields(existing, input, [
      'checkIn',
      'checkOut',
      'roomId',
      'adults',
      'children',
      'notes',
    ]);
    await auditService.record({
      userId,
      action: AuditAction.UPDATE,
      entity: AuditEntity.RESERVATION,
      entityId: id,
      summary: `Reservation ${id} updated`,
      before: changes.before,
      after: changes.after,
    });

    return updated;
  },

  async updateStatus(id: number, input: UpdateReservationStatusInput, userId: number) {
    const existing = await this.findById(id);

    const allowed = ALLOWED_TRANSITIONS[existing.status] ?? [];
    if (!allowed.includes(input.status))
      throw new ApiError(
        409,
        `Cannot change status from ${existing.status} to ${input.status}`,
        'INVALID_STATUS_TRANSITION',
      );

    const notes = input.note
      ? [existing.notes, input.note].filter(Boolean).join(' | ')
      : existing.notes;

    const updated = await prisma.reservation.update({
      where: { id },
      data: { status: input.status, notes },
      include: { room: { include: { type: true } }, guest: true, createdBy: true },
    });

    await auditService.record({
      userId,
      action: AuditAction.STATUS_CHANGE,
      entity: AuditEntity.RESERVATION,
      entityId: id,
      summary: `Reservation ${id} ${input.status.toLowerCase()}`,
      before: { status: existing.status },
      after: { status: input.status },
    });

    if (input.status === ReservationStatus.CANCELLED) {
      await notificationService.notify({
        type: NotificationType.RESERVATION_CANCELLED,
        title: `Reservation ${id} cancelled`,
        body: `${updated.guest.fullName} cancelled room ${updated.room.number}`,
        link: `/reservations/${id}`,
        entity: AuditEntity.RESERVATION,
        entityId: id,
        actorId: userId,
      });
    }

    if (input.status === ReservationStatus.CONFIRMED) guestEmailService.bookingConfirmed(updated);
    if (input.status === ReservationStatus.CANCELLED) guestEmailService.bookingCancelled(updated);

    return updated;
  },

  async recordPrepayment(id: number, input: PrepaymentInput, userId: number) {
    const existing = await this.findById(id);
    if (
      existing.status !== ReservationStatus.PENDING &&
      existing.status !== ReservationStatus.CONFIRMED
    )
      throw new ApiError(
        409,
        `Cannot record a prepayment on a ${existing.status} reservation`,
        'INVALID_STATUS_TRANSITION',
      );

    if (new Prisma.Decimal(input.amount).gt(existing.totalAmount))
      throw new ApiError(
        400,
        `Prepayment exceeds the reservation total of ${existing.totalAmount.toFixed(2)}`,
        'OVERPAYMENT',
      );

    const confirming = existing.status === ReservationStatus.PENDING;

    const updated = await prisma.$transaction(async (tx) => {
      // The folio is the ledger; open it now so the deposit has a home before check-in.
      const folio = await tx.folio.upsert({
        where: { reservationId: id },
        create: { reservationId: id },
        update: {},
      });
      await tx.payment.create({
        data: {
          folioId: folio.id,
          amount: new Prisma.Decimal(input.amount),
          method: input.method,
          reference: input.reference,
          recordedById: userId,
        },
      });
      return tx.reservation.update({
        where: { id },
        data: confirming ? { status: ReservationStatus.CONFIRMED } : {},
        include: { room: { include: { type: true } }, guest: true, createdBy: true },
      });
    });

    await auditService.record({
      userId,
      action: confirming ? AuditAction.STATUS_CHANGE : AuditAction.CREATE,
      entity: AuditEntity.RESERVATION,
      entityId: id,
      summary: `Prepayment of ${input.amount} recorded on reservation ${id}`,
      ...(confirming
        ? { before: { status: existing.status }, after: { status: ReservationStatus.CONFIRMED } }
        : {}),
    });

    // A deposit is the other way a PENDING hold becomes CONFIRMED.
    if (confirming) guestEmailService.bookingConfirmed(updated);

    return updated;
  },

  // Cron sweep. Arrivals that never checked in past the grace cutoff:
  // a CONFIRMED booking becomes NO_SHOW (deposit stays parked on the folio for staff to settle),
  // an unconfirmed PENDING hold is auto-cancelled with a note. Both free the dates.
  async runNoShowSweep(now = new Date()) {
    const cutoff = new Date(now.getTime() - NO_SHOW_GRACE_HOURS * 60 * 60 * 1000);
    const stale = await prisma.reservation.findMany({
      where: {
        status: { in: [ReservationStatus.CONFIRMED, ReservationStatus.PENDING] },
        checkedInAt: null,
        checkIn: { lt: cutoff },
      },
    });

    let noShow = 0;
    let cancelled = 0;
    for (const r of stale) {
      const next =
        r.status === ReservationStatus.CONFIRMED
          ? ReservationStatus.NO_SHOW
          : ReservationStatus.CANCELLED;
      const note = 'Auto-cancelled: unconfirmed hold expired past check-in';
      await prisma.reservation.update({
        where: { id: r.id },
        data: {
          status: next,
          ...(next === ReservationStatus.CANCELLED
            ? { notes: r.notes ? `${r.notes}\n${note}` : note }
            : {}),
        },
      });
      await auditService.record({
        userId: null,
        action: AuditAction.STATUS_CHANGE,
        entity: AuditEntity.RESERVATION,
        entityId: r.id,
        summary: `Reservation ${r.id} auto-marked ${next} (no arrival by cutoff)`,
        before: { status: r.status },
        after: { status: next },
      });
      // Sweep runs unattended, so there is no actor to exclude.
      await notificationService.notify({
        type:
          next === ReservationStatus.NO_SHOW
            ? NotificationType.RESERVATION_NO_SHOW
            : NotificationType.RESERVATION_CANCELLED,
        title: `Reservation ${r.id} auto-marked ${next.toLowerCase().replace('_', ' ')}`,
        body: `No arrival by the cutoff for room ${r.roomId}`,
        link: `/reservations/${r.id}`,
        entity: AuditEntity.RESERVATION,
        entityId: r.id,
        actorId: null,
      });

      if (next === ReservationStatus.NO_SHOW) noShow += 1;
      else cancelled += 1;
    }
    return { noShow, cancelled };
  },

  // Undo a no-show (guest turned up late). Re-checks the dates in case the room was rebooked.
  async reinstate(id: number, userId: number) {
    const existing = await this.findById(id);
    if (existing.status !== ReservationStatus.NO_SHOW)
      throw new ApiError(
        409,
        `Only a no-show reservation can be reinstated, not a ${existing.status} one`,
        'INVALID_STATUS_TRANSITION',
      );
    await this.assertRoomAvailable(existing.roomId, existing.checkIn, existing.checkOut, id);

    const updated = await prisma.reservation.update({
      where: { id },
      data: { status: ReservationStatus.CONFIRMED },
      include: { room: { include: { type: true } }, guest: true, createdBy: true },
    });
    await auditService.record({
      userId,
      action: AuditAction.STATUS_CHANGE,
      entity: AuditEntity.RESERVATION,
      entityId: id,
      summary: `Reservation ${id} reinstated from no-show`,
      before: { status: ReservationStatus.NO_SHOW },
      after: { status: ReservationStatus.CONFIRMED },
    });
    return updated;
  },

  async checkIn(id: number, userId: number) {
    const existing = await this.findById(id);

    if (existing.status !== ReservationStatus.CONFIRMED)
      throw new ApiError(
        409,
        `Cannot check in a ${existing.status} reservation`,
        'INVALID_STATUS_TRANSITION',
      );

    const { idType, idCode, idUrl } = existing.guest;
    if (!idType || !idCode || !idUrl)
      throw new ApiError(400, 'Guest ID must be captured before check-in', 'ID_REQUIRED');

    if (existing.room.status !== RoomStatus.AVAILABLE)
      throw new ApiError(
        409,
        `Room ${existing.room.number} is not ready for check-in (currently ${existing.room.status})`,
        'ROOM_NOT_AVAILABLE',
      );

    const nights = nightsBetween(existing.checkIn, existing.checkOut);
    const reservation = await prisma.$transaction(async (tx) => {
      // check-in if room is still available
      const claimed = await tx.room.updateMany({
        where: { id: existing.roomId, status: RoomStatus.AVAILABLE },
        data: { status: RoomStatus.OCCUPIED },
      });

      if (claimed.count === 0)
        throw new ApiError(409, 'Room is no longer available', 'ROOM_NOT_AVAILABLE');

      // initialize folio with room charge
      await tx.folio.create({
        data: {
          reservationId: id,
          status: FolioStatus.OPEN,
          items: {
            create: {
              description: `Room charge (${nights} night${nights === 1 ? '' : 's'})`,
              amount: existing.totalAmount,
              category: FolioCategory.ROOM,
            },
          },
        },
      });

      // reservation = CHECKED_IN
      return tx.reservation.update({
        where: { id },
        data: { status: ReservationStatus.CHECKED_IN, checkedInAt: new Date() },
        include: {
          room: { include: { type: true } },
          guest: true,
          createdBy: true,
          folio: {
            include: { items: true },
          },
        },
      });
    }); // endtransaction

    emitRoomStatus(reservation.room);

    await auditService.record({
      userId,
      action: AuditAction.STATUS_CHANGE,
      entity: AuditEntity.RESERVATION,
      entityId: id,
      summary: `Reservation ${id} checked in`,
      before: { status: existing.status },
      after: { status: ReservationStatus.CHECKED_IN },
    });

    await notificationService.notify({
      type: NotificationType.GUEST_CHECKED_IN,
      title: `${reservation.guest.fullName} checked in`,
      body: `Room ${reservation.room.number} is now occupied`,
      link: `/reservations/${id}`,
      entity: AuditEntity.RESERVATION,
      entityId: id,
      actorId: userId,
    });

    return reservation;
  },

  // Close folio, free the room to CLEANING, raise the cleaning task, mark CHECKED_OUT.
  // Runs inside a caller-supplied transaction so checkout finalize() can compose it atomically.
  async checkOutInTx(
    tx: Prisma.TransactionClient,
    reservation: { id: number; roomId: number },
    userId: number,
  ) {
    await tx.folio.update({
      where: { reservationId: reservation.id },
      data: { status: FolioStatus.CLOSED, closedAt: new Date() },
    });

    await tx.room.update({
      where: { id: reservation.roomId },
      data: { status: RoomStatus.CLEANING },
    });

    const task = await tx.houseKeepingTask.create({
      data: {
        roomId: reservation.roomId,
        taskType: HouseKeepingType.CLEANING,
        status: HouseKeepingStatus.PENDING,
        createdById: userId,
      },
    });

    const updated = await tx.reservation.update({
      where: { id: reservation.id },
      data: { status: ReservationStatus.CHECKED_OUT, checkedOutAt: new Date() },
      include: {
        room: { include: { type: true } },
        guest: true,
        createdBy: true,
        folio: { include: { items: true } },
      },
    });

    return { reservation: updated, task };
  },

  async checkOut(id: number, userId: number) {
    const existing = await this.findById(id);

    if (existing.status !== ReservationStatus.CHECKED_IN)
      throw new ApiError(
        409,
        `Cannot check out a ${existing.status} reservation`,
        'INVALID_STATUS_TRANSITION',
      );

    const result = await prisma.$transaction((tx) => this.checkOutInTx(tx, existing, userId));

    emitRoomStatus(result.reservation.room);
    emitTaskCreated(result.task);

    await auditService.record({
      userId,
      action: AuditAction.STATUS_CHANGE,
      entity: AuditEntity.RESERVATION,
      entityId: id,
      summary: `Reservation ${id} checked out`,
      before: { status: existing.status },
      after: { status: ReservationStatus.CHECKED_OUT },
    });

    return result;
  },

  async extendStay(id: number, input: ExtendReservationInput, userId: number) {
    const existing = await this.findById(id);
    if (existing.status !== ReservationStatus.CHECKED_IN)
      throw new ApiError(
        409,
        `Cannot extend a ${existing.status} reservation`,
        'INVALID_STATUS_TRANSITION',
      );

    if (input.checkOut <= existing.checkOut)
      throw new ApiError(
        400,
        'New checkOut must be after the current checkOut',
        'VALIDATION_ERROR',
      );

    const folio = await prisma.folio.findUnique({ where: { reservationId: id } });
    if (!folio) throw new ApiError(404, 'Folio not found', 'FOLIO_NOT_FOUND');

    await this.assertRoomAvailable(existing.roomId, existing.checkOut, input.checkOut, id);

    const extraNights = nightsBetween(existing.checkOut, input.checkOut);
    const { total } = await roomService.priceForStay(
      existing.roomId,
      existing.checkOut,
      input.checkOut,
    );
    const extra = new Prisma.Decimal(total);

    const updated = await prisma.$transaction(async (tx) => {
      await tx.folioItem.create({
        data: {
          folioId: folio.id,
          description: `Room charge (${extraNights} extra night${extraNights === 1 ? '' : 's'})`,
          amount: extra,
          category: FolioCategory.ROOM,
        },
      });
      return tx.reservation.update({
        where: { id },
        data: { checkOut: input.checkOut, totalAmount: existing.totalAmount.add(extra) },
        include: {
          room: { include: { type: true } },
          guest: true,
          createdBy: true,
          folio: { include: { items: true } },
        },
      });
    });

    await auditService.record({
      userId,
      action: AuditAction.UPDATE,
      entity: AuditEntity.RESERVATION,
      entityId: id,
      summary: `Reservation ${id} extended by ${extraNights} night(s)`,
      before: { checkOut: existing.checkOut.toISOString().slice(0, 10) },
      after: { checkOut: input.checkOut.toISOString().slice(0, 10) },
    });

    return updated;
  },

  async addFolioItems(reservationId: number, input: AddFolioItemsInput, userId: number) {
    const reservation = await this.findById(reservationId);
    if (reservation.status !== ReservationStatus.CHECKED_IN)
      throw new ApiError(
        409,
        `Cannot add folio charge to a ${reservation.status} reservation`,
        'INVALID_STATUS_TRANSITION',
      );

    const folio = await prisma.folio.findUnique({ where: { reservationId } });
    if (!folio) throw new ApiError(404, 'Folio not found', 'FOLIO_NOT_FOUND');
    if (folio.status !== FolioStatus.OPEN)
      throw new ApiError(409, 'Folio is already closed', 'INVALID_STATUS_TRANSITION');

    const items = input.items.map((i) => ({
      description: i.description,
      category: i.category,
      quantity: i.quantity ?? null,
      unitPrice: i.unitPrice ?? null,
      amount: i.amount ?? new Prisma.Decimal(i.unitPrice!).mul(i.quantity!),
    }));

    const updated = await prisma.folio.update({
      where: { id: folio.id },
      data: { items: { create: items } },
      include: { items: true },
    });

    const addedTotal = items.reduce((sum, i) => sum.add(i.amount), new Prisma.Decimal(0));
    await auditService.record({
      userId,
      action: AuditAction.UPDATE,
      entity: AuditEntity.RESERVATION,
      entityId: reservationId,
      summary: `Added ${items.length} folio charge(s) totaling ${addedTotal.toString()} to reservation ${reservationId}`,
      after: {
        items: items.map((i) => ({
          description: i.description,
          category: i.category,
          amount: i.amount.toString(),
        })),
      },
    });

    return updated;
  },

  async getFolio(reservationId: number) {
    const folio = await prisma.folio.findUnique({
      where: { reservationId },
      include: { items: true },
    });

    if (!folio) throw new ApiError(404, 'Folio not found', 'FOLIO_NOT_FOUND');
    return folio;
  },

  async stats() {
    const [byStatus, total] = await Promise.all([
      prisma.reservation.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.reservation.count(),
    ]);
    const count = (s: ReservationStatus) => byStatus.find((r) => r.status === s)?._count._all ?? 0;
    return {
      pending: count(ReservationStatus.PENDING),
      confirmed: count(ReservationStatus.CONFIRMED),
      checkedIn: count(ReservationStatus.CHECKED_IN),
      checkedOut: count(ReservationStatus.CHECKED_OUT),
      cancelled: count(ReservationStatus.CANCELLED),
      noShow: count(ReservationStatus.NO_SHOW),
      total,
    };
  },
};
