import { IdType, Prisma } from '@prisma/client';
import { prisma } from '../prisma/client';
import {
  CreateGuestInput,
  ListGuestsQuery,
  UpdateGuestInput,
} from '../validators/guest.validators';
import { notFoundError } from '../utils/errors';
import { uploadService } from './upload.service';
import { ApiError } from '../utils/api-error';
import { auditService, AuditAction, AuditEntity, diffFields } from './audit.service';
import { BLOCKING_STATUSES } from './reservation.service';

export const guestService = {
  async create(input: CreateGuestInput, userId: number) {
    const guest = await prisma.guest.create({ data: input });
    await auditService.record({
      userId,
      action: AuditAction.CREATE,
      entity: AuditEntity.GUEST,
      entityId: guest.id,
      summary: `Guest ${guest.fullName} created`,
      after: { fullName: guest.fullName, phone: guest.phone },
    });
    return guest;
  },

  async captureIdDocument(
    id: number,
    input: { buffer: Buffer; idType: IdType; idCode: string },
    userId: number,
  ) {
    await this.findById(id);
    const idUrl = await uploadService.uploadIdImage(input.buffer);
    try {
      const guest = await prisma.guest.update({
        where: { id },
        data: { idUrl, idType: input.idType, idCode: input.idCode },
        select: { id: true, idType: true, idCode: true, idUrl: true },
      });
      await auditService.record({
        userId,
        action: AuditAction.UPDATE,
        entity: AuditEntity.GUEST,
        entityId: id,
        summary: `Guest ${id} ID document captured`,
        after: { idType: guest.idType },
      });
      return guest;
    } catch (err) {
      if ((err as { code?: string }).code === 'P2002')
        throw new ApiError(
          409,
          'This ID document already belongs to another guest',
          'ALREADY_EXISTS',
        );
      throw err;
    }
  },

  async findAll(query: ListGuestsQuery) {
    const { page, limit, search, excludeReserved, from, to } = query;

    const where: Prisma.GuestWhereInput = {};
    if (search)
      where.OR = [
        { phone: { contains: search } },
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];

    // Keeps a guest who already holds a stay out of the new-booking picker. With dates it only
    // hides guests booked across those nights, so a future stay does not block a nearer one.
    if (excludeReserved)
      where.reservations = {
        none: {
          status: { in: BLOCKING_STATUSES },
          ...(from && to ? { checkIn: { lt: to }, checkOut: { gt: from } } : {}),
        },
      };

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      prisma.guest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.guest.count({ where }),
    ]);

    return { data, meta: { page, limit, total } };
  },

  async findById(id: number) {
    const guest = await prisma.guest.findUnique({ where: { id } });

    if (!guest) throw notFoundError('Guest');
    return guest;
  },

  async update(id: number, input: UpdateGuestInput, userId: number) {
    const existing = await this.findById(id);
    const updated = await prisma.guest.update({ where: { id }, data: input });

    const changes = diffFields(existing, input, [
      'fullName',
      'nationality',
      'email',
      'phone',
      'idType',
    ]);
    await auditService.record({
      userId,
      action: AuditAction.UPDATE,
      entity: AuditEntity.GUEST,
      entityId: id,
      summary: `Guest ${id} updated`,
      before: changes.before,
      after: changes.after,
    });

    return updated;
  },
};
