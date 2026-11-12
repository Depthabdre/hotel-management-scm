import { Amenity, Prisma } from '@prisma/client';
import { prisma } from '../prisma/client';
import { ApiError } from '../utils/api-error';
import { auditService, AuditAction, AuditEntity } from './audit.service';
import { CreateAmenityInput, ListAmenitiesQuery } from '../validators/room-type.validators';

// Keys are derived, never typed by hand, so the same amenity cannot arrive twice misspelt.
export const toKey = (label: string) =>
  label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

// Staff can add an amenity mid form, so it needs an icon before anyone picks one.
const DEFAULT_ICON = 'check';

export const amenityService = {
  async findAll(query: ListAmenitiesQuery) {
    const where: Prisma.AmenityWhereInput = {
      ...(query.includeInactive ? {} : { active: true }),
      ...(query.search ? { label: { contains: query.search, mode: 'insensitive' } } : {}),
    };
    return prisma.amenity.findMany({ where, orderBy: { label: 'asc' } });
  },

  /** Key to amenity, for turning the keys stored on a room type back into labels and icons. */
  async catalogue(): Promise<Map<string, Amenity>> {
    const all = await prisma.amenity.findMany();
    return new Map(all.map((a) => [a.key, a]));
  },

  /**
   * Accepts catalogue keys and free text alike and returns keys. An unrecognised value is added
   * to the catalogue rather than rejected, so a custom amenity still gets one row and one icon
   * instead of becoming three spellings of the same thing.
   */
  async resolveKeys(values: string[] | undefined, userId: number): Promise<string[] | undefined> {
    if (!values) return undefined;

    const keys = [...new Set(values.map(toKey).filter(Boolean))];
    if (!keys.length) return [];

    const known = await prisma.amenity.findMany({ where: { key: { in: keys } } });
    const seen = new Set(known.map((a) => a.key));

    for (const value of values) {
      const key = toKey(value);
      if (!key || seen.has(key)) continue;
      seen.add(key);

      const created = await prisma.amenity.create({
        data: { key, label: value.trim(), icon: DEFAULT_ICON },
      });
      await auditService.record({
        userId,
        action: AuditAction.CREATE,
        entity: AuditEntity.AMENITY,
        entityId: created.id,
        summary: `Amenity "${created.label}" added from a room type`,
      });
    }

    return keys;
  },

  async create(input: CreateAmenityInput, userId: number) {
    const key = toKey(input.label);
    if (!key) throw new ApiError(400, 'Label must contain letters or digits', 'VALIDATION_ERROR');

    const existing = await prisma.amenity.findUnique({ where: { key } });
    if (existing) throw new ApiError(409, 'That amenity already exists', 'AMENITY_EXISTS');

    const amenity = await prisma.amenity.create({ data: { key, ...input } });

    await auditService.record({
      userId,
      action: AuditAction.CREATE,
      entity: AuditEntity.AMENITY,
      entityId: amenity.id,
      summary: `Amenity "${amenity.label}" created`,
      after: { key: amenity.key, icon: amenity.icon },
    });

    return amenity;
  },

  // Deactivate rather than delete, so keys already stored on a room type never dangle.
  async setActive(id: number, active: boolean, userId: number) {
    const amenity = await prisma.amenity.update({ where: { id }, data: { active } });

    await auditService.record({
      userId,
      action: AuditAction.STATUS_CHANGE,
      entity: AuditEntity.AMENITY,
      entityId: id,
      summary: `Amenity "${amenity.label}" ${active ? 'activated' : 'deactivated'}`,
      after: { active },
    });

    return amenity;
  },
};
