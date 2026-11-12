import { Prisma } from '@prisma/client';
import { prisma } from '../prisma/client';
import { ApiError } from '../utils/api-error';
import {
  CreateSeasonalPriceInput,
  ListSeasonalPricesQuery,
  UpdateSeasonalPriceInput,
} from '../validators/seasonal-price.validators';
import { notFoundError } from '../utils/errors';
import { auditService, AuditAction, AuditEntity, diffFields } from './audit.service';

export const seasonalPriceService = {
  async assertNoOverlap(
    roomTypeId: number | null,
    startDate: Date,
    endDate: Date,
    excludeId?: number,
  ) {
    const overlap = await prisma.seasonalPrice.count({
      where: {
        // A typed price conflicts with its own type and with any "All" (null)
        // price; an "All" price conflicts with every type, so it matches all.
        ...(roomTypeId ? { OR: [{ roomTypeId }, { roomTypeId: null }] } : {}),
        active: true,
        startDate: { lte: endDate },
        endDate: { gte: startDate },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
    if (overlap) {
      throw new ApiError(
        409,
        'Overlapping seasonal price exists for this type',
        'SEASONAL_OVERLAP',
      );
    }
  },

  async create(input: CreateSeasonalPriceInput, userId: number) {
    const roomTypeId = input.roomTypeId ?? null;
    await this.assertNoOverlap(roomTypeId, input.startDate, input.endDate);
    const price = await prisma.seasonalPrice.create({
      data: { ...input, roomTypeId },
      include: { roomType: true },
    });
    await auditService.record({
      userId,
      action: AuditAction.CREATE,
      entity: AuditEntity.SEASONAL_PRICE,
      entityId: price.id,
      summary: `Seasonal price "${price.name}" created`,
      after: { name: price.name, type: price.roomType?.name ?? 'All', rate: price.rate.toString() },
    });
    return price;
  },

  async findAll(query: ListSeasonalPricesQuery) {
    const { page, limit, activeOnly, search, ...filters } = query;

    const where: Prisma.SeasonalPriceWhereInput = {
      ...filters,
      ...(activeOnly ? { active: true } : {}),
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    };

    const offset = (page - 1) * limit;

    const [data, total] = await Promise.all([
      prisma.seasonalPrice.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
      }),
      prisma.seasonalPrice.count({ where }),
    ]);

    return { data, meta: { page, limit, total } };
  },

  async findById(id: number) {
    const seasonalPrice = await prisma.seasonalPrice.findUnique({
      where: { id },
    });

    if (!seasonalPrice) throw notFoundError('Seasonal Price');

    return seasonalPrice;
  },

  async update(id: number, input: UpdateSeasonalPriceInput, userId: number) {
    const existing = await this.findById(id);
    // `type: null` is a meaningful update ("All"); only `undefined` means "unchanged".
    const roomTypeId = input.roomTypeId !== undefined ? input.roomTypeId : existing.roomTypeId;
    const startDate = input.startDate ?? existing.startDate;
    const endDate = input.endDate ?? existing.endDate;

    if (endDate <= startDate) {
      throw new ApiError(400, 'endDate must be after startDate', 'VALIDATION_ERROR');
    }
    if (input.roomTypeId !== undefined || input.startDate || input.endDate) {
      await this.assertNoOverlap(roomTypeId, startDate, endDate, id);
    }
    const updated = await prisma.seasonalPrice.update({ where: { id }, data: input });

    const changes = diffFields(existing, input, [
      'roomTypeId',
      'name',
      'startDate',
      'endDate',
      'rate',
    ]);
    await auditService.record({
      userId,
      action: AuditAction.UPDATE,
      entity: AuditEntity.SEASONAL_PRICE,
      entityId: id,
      summary: `Seasonal price "${existing.name}" updated`,
      before: changes.before,
      after: changes.after,
    });

    return updated;
  },

  async remove(id: number, userId: number) {
    const existing = await this.findById(id);
    const removed = await prisma.seasonalPrice.update({
      where: { id },
      data: { active: false },
    });
    await auditService.record({
      userId,
      action: AuditAction.DELETE,
      entity: AuditEntity.SEASONAL_PRICE,
      entityId: id,
      summary: `Seasonal price "${existing.name}" removed`,
      before: { active: true },
      after: { active: false },
    });
    return removed;
  },
};
