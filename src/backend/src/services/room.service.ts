import { prisma } from '../prisma/client';
import { emitRoomStatus } from '../sockets/emit';
import { notFoundError } from '../utils/errors';
import { CreateRoomInput, ListRoomsQuery, UpdateRoomInput } from '../validators/room.validators';
import { NotificationType, Prisma, ReservationStatus, RoomStatus } from '@prisma/client';
import { auditService, AuditAction, AuditEntity } from './audit.service';
import { notificationService } from './notification.service';

// Rooms are almost never useful without their type, which now owns price and capacity.
const roomInclude = { type: true } satisfies Prisma.RoomInclude;

export const roomService = {
  async create(input: CreateRoomInput, userId: number) {
    const room = await prisma.room.create({ data: input, include: roomInclude });
    await auditService.record({
      userId,
      action: AuditAction.CREATE,
      entity: AuditEntity.ROOM,
      entityId: room.id,
      summary: `Room ${room.number} created`,
      after: { number: room.number, type: room.type.name, status: room.status },
    });
    return room;
  },

  async findById(id: number) {
    const room = await prisma.room.findUnique({ where: { id }, include: roomInclude });
    if (!room) throw notFoundError('Room');
    return room;
  },

  async findAll(query: ListRoomsQuery) {
    const { page, limit, includeInactive, search, roomTypeId, ...filters } = query;

    const where: Prisma.RoomWhereInput = {
      ...filters,
      ...(roomTypeId ? { roomTypeId } : {}),
      ...(includeInactive ? {} : { active: true }),
      // Free-text search across room number and the type it belongs to.
      ...(search
        ? {
            OR: [
              { number: { contains: search, mode: 'insensitive' } },
              { type: { name: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const offset = (page - 1) * limit;
    const [data, total] = await Promise.all([
      prisma.room.findMany({
        where,
        include: roomInclude,
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
      }),
      prisma.room.count({ where }),
    ]);

    return { data, meta: { page, limit, total } };
  },

  async update(id: number, input: UpdateRoomInput, userId: number) {
    const existing = await this.findById(id);
    const room = await prisma.room.update({ where: { id }, data: input, include: roomInclude });
    if (input.status !== undefined) emitRoomStatus(room);

    const statusChanged = input.status !== undefined && input.status !== existing.status;
    await auditService.record({
      userId,
      action: statusChanged ? AuditAction.STATUS_CHANGE : AuditAction.UPDATE,
      entity: AuditEntity.ROOM,
      entityId: id,
      summary: statusChanged
        ? `Room ${existing.number} status ${existing.status} to ${input.status}`
        : `Room ${existing.number} updated`,
      ...(statusChanged
        ? { before: { status: existing.status }, after: { status: input.status } }
        : {}),
    });

    const outOfService =
      input.status === RoomStatus.MAINTENANCE || input.status === RoomStatus.OUT_OF_ORDER;
    if (statusChanged && outOfService) {
      await notificationService.notify({
        type: NotificationType.ROOM_MAINTENANCE,
        title: `Room ${room.number} is ${input.status === RoomStatus.MAINTENANCE ? 'under maintenance' : 'out of order'}`,
        body: `Room ${room.number} moved from ${existing.status} to ${input.status}`,
        link: `/rooms/${id}`,
        entity: AuditEntity.ROOM,
        entityId: id,
        actorId: userId,
      });
    }

    return room;
  },

  async deactivate(id: number, userId: number) {
    const existing = await this.findById(id);
    const room = await prisma.room.update({
      where: { id },
      data: { active: false },
      include: roomInclude,
    });
    await auditService.record({
      userId,
      action: AuditAction.DELETE,
      entity: AuditEntity.ROOM,
      entityId: id,
      summary: `Room ${existing.number} deactivated`,
      before: { active: true },
      after: { active: false },
    });
    return room;
  },

  async availableForStay(params: {
    from?: Date;
    to?: Date;
    roomTypeId?: number;
    capacity?: number;
    page: number;
    limit: number;
  }) {
    const { from, to, roomTypeId, capacity, page, limit } = params;
    const where: Prisma.RoomWhereInput = {
      active: true,
      // An inactive type is not bookable. Derived here rather than cascaded onto each room,
      // so reactivating a type cannot silently make a room booked out for maintenance live.
      type: {
        active: true,
        ...(capacity ? { capacity: { gte: capacity } } : {}),
      },
      ...(roomTypeId ? { roomTypeId } : {}),
      ...(from && to
        ? {
            reservations: {
              none: {
                status: {
                  in: [
                    ReservationStatus.PENDING,
                    ReservationStatus.CONFIRMED,
                    ReservationStatus.CHECKED_IN,
                  ],
                },
                checkIn: { lt: to },
                checkOut: { gt: from },
              },
            },
          }
        : { status: RoomStatus.AVAILABLE }),
    };

    const [data, total] = await Promise.all([
      prisma.room.findMany({
        where,
        include: roomInclude,
        orderBy: { number: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.room.count({ where }),
    ]);

    return { data, meta: { page, limit, total } };
  },

  async priceForStay(roomId: number, from: Date, to: Date) {
    const room = await this.findById(roomId);
    const seasons = await prisma.seasonalPrice.findMany({
      where: {
        // The room's own type, plus "All" (null) prices that cover every type.
        OR: [{ roomTypeId: room.roomTypeId }, { roomTypeId: null }],
        active: true,
        startDate: { lte: to },
        endDate: { gte: from },
      },
    });

    let total = new Prisma.Decimal(0);
    const breakdown: {
      date: string;
      rate: string;
      source: 'base' | 'seasonal';
      seasonalPriceId?: number;
    }[] = [];

    for (let d = new Date(from); d < to; d.setUTCDate(d.getUTCDate() + 1)) {
      // A type-specific price wins over an "All" price on the same date.
      const matches = seasons.filter((s) => d >= s.startDate && d <= s.endDate);
      const season = matches.find((s) => s.roomTypeId === room.roomTypeId) ?? matches[0];
      const rate = season ? season.rate : room.type.basePrice;
      total = total.add(rate);
      breakdown.push({
        date: d.toISOString().slice(0, 10),
        rate: rate.toString(),
        source: season ? 'seasonal' : 'base',
        ...(season ? { seasonalPriceId: season.id } : {}),
      });
    }

    return {
      roomId: room.id,
      type: room.type.name,
      roomTypeId: room.roomTypeId,
      from: from.toISOString().slice(0, 10),
      to: to.toISOString().slice(0, 10),
      nights: breakdown.length,
      total: total.toString(),
      breakdown,
    };
  },

  async stats() {
    const [byStatus, total] = await Promise.all([
      prisma.room.groupBy({
        by: ['status'],
        where: { active: true },
        _count: { _all: true },
      }),
      prisma.room.count({ where: { active: true } }),
    ]);

    const count = (s: RoomStatus) => byStatus.find((r) => r.status === s)?._count._all ?? 0;
    return {
      available: count(RoomStatus.AVAILABLE),
      occupied: count(RoomStatus.OCCUPIED),
      cleaning: count(RoomStatus.CLEANING),
      maintenance: count(RoomStatus.MAINTENANCE),
      outOfOrder: count(RoomStatus.OUT_OF_ORDER),
      total,
    };
  },
};
