import { Prisma, SeasonalPrice } from '@prisma/client';
import { prisma } from '../prisma/client';
import { ApiError } from '../utils/api-error';
import { notFoundError } from '../utils/errors';
import { logger } from '../utils/logger';
import { publicIdFromUrl } from '../utils/cloudinary-url';
import { uploadService } from './upload.service';
import { amenityService } from './amenity.service';
import { auditService, AuditAction, AuditEntity } from './audit.service';
import { serializeRoomType, RoomTypeRecord } from '../serializers/room-type.serializer';
import {
  CreateRoomTypeInput,
  ImageInput,
  ListRoomTypesQuery,
  UpdateRoomTypeInput,
} from '../validators/room-type.validators';

const typeInclude = {
  images: { orderBy: { position: 'asc' } },
  _count: { select: { rooms: true } },
} satisfies Prisma.RoomTypeInclude;

const toCode = (name: string) =>
  name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

const today = () => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

/** The seasonal price in force today, per type. A typed price wins over an "All" price. */
async function seasonalToday(typeIds: number[]) {
  if (!typeIds.length) return new Map<number, SeasonalPrice>();

  const now = today();
  const prices = await prisma.seasonalPrice.findMany({
    where: {
      active: true,
      startDate: { lte: now },
      endDate: { gte: now },
      OR: [{ roomTypeId: { in: typeIds } }, { roomTypeId: null }],
    },
  });

  const forAll = prices.find((p) => p.roomTypeId === null);
  const map = new Map<number, SeasonalPrice>();
  for (const id of typeIds) {
    const hit = prices.find((p) => p.roomTypeId === id) ?? forAll;
    if (hit) map.set(id, hit);
  }
  return map;
}

async function present(types: RoomTypeRecord[]) {
  const [catalogue, seasonal] = await Promise.all([
    amenityService.catalogue(),
    seasonalToday(types.map((t) => t.id)),
  ]);
  return types.map((t) => serializeRoomType(t, catalogue, seasonal.get(t.id)));
}

async function assertCodeFree(code: string, excludeId?: number) {
  const clash = await prisma.roomType.findFirst({
    where: { code, ...(excludeId ? { id: { not: excludeId } } : {}) },
  });
  if (clash) throw new ApiError(409, 'That room type code is taken', 'ROOM_TYPE_ALREADY_EXISTS');
}

function resolveImages(images: ImageInput[]) {
  const coverAt = Math.max(
    images.findIndex((i) => i.isCover),
    0,
  );
  return images.map((image, index) => ({
    url: image.url,
    // Only assets we uploaded can be deleted later. An external url is a link we merely keep.
    publicId: image.publicId || publicIdFromUrl(image.url),
    caption: image.caption ?? null,
    position: index,
    isCover: index === coverAt,
  }));
}

/**
 * Replaces the gallery with exactly what was sent, in the order it was sent. Images that are
 * kept hold on to their id, and images that drop out take their Cloudinary asset with them.
 */
async function syncImages(roomTypeId: number, images: ImageInput[]) {
  const incoming = resolveImages(images);

  const existing = await prisma.roomTypeImage.findMany({ where: { roomTypeId } });
  const wanted = new Set(incoming.map((i) => i.url));
  const dropped = existing.filter((e) => !wanted.has(e.url));

  if (dropped.length) {
    await prisma.roomTypeImage.deleteMany({ where: { id: { in: dropped.map((d) => d.id) } } });
    for (const image of dropped) {
      if (!image.publicId) continue;
      // The row is gone either way; a failed Cloudinary delete only leaves an orphan file.
      await uploadService
        .destroy(image.publicId)
        .catch((e) => logger.error('Cloudinary delete', e));
    }
  }

  const byUrl = new Map(existing.map((e) => [e.url, e]));
  for (const image of incoming) {
    const match = byUrl.get(image.url);

    if (match) await prisma.roomTypeImage.update({ where: { id: match.id }, data: image });
    else await prisma.roomTypeImage.create({ data: { roomTypeId, ...image } });
  }
}

export const roomTypeService = {
  async create(input: CreateRoomTypeInput, userId: number) {
    const { images, code, amenities, ...rest } = input;

    const existing = await prisma.roomType.findUnique({ where: { name: rest.name } });
    if (existing)
      throw new ApiError(409, 'That room type already exists', 'ROOM_TYPE_ALREADY_EXISTS');

    const resolvedCode = code || toCode(rest.name);
    await assertCodeFree(resolvedCode);

    const gallery = images?.length ? resolveImages(images) : [];

    const type = await prisma.roomType.create({
      data: {
        ...rest,
        code: resolvedCode,
        amenities: (await amenityService.resolveKeys(amenities, userId)) ?? [],
        images: { create: gallery },
      },
    });

    await auditService.record({
      userId,
      action: AuditAction.CREATE,
      entity: AuditEntity.ROOM_TYPE,
      entityId: type.id,
      summary: `Room type "${type.name}" created`,
      after: { name: type.name, basePrice: type.basePrice.toString(), capacity: type.capacity },
    });

    return this.findById(type.id);
  },

  async findAll(query: ListRoomTypesQuery) {
    const { page, limit, search, includeInactive } = query;

    const where: Prisma.RoomTypeWhereInput = {
      ...(includeInactive ? {} : { active: true }),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [types, total] = await Promise.all([
      prisma.roomType.findMany({
        where,
        include: typeInclude,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.roomType.count({ where }),
    ]);

    return { data: await present(types), meta: { page, limit, total } };
  },

  /** Accepts an id or a code, since a code reads better in a link than a number. */
  async findByRef(ref: string) {
    const id = Number(ref);
    const type = await prisma.roomType.findFirst({
      where: Number.isInteger(id) && id > 0 ? { id } : { code: ref.toUpperCase() },
      include: typeInclude,
    });
    if (!type) throw notFoundError('Room type');

    return (await present([type]))[0];
  },

  async findById(id: number) {
    return this.findByRef(String(id));
  },

  async update(id: number, input: UpdateRoomTypeInput, userId: number) {
    const existing = await prisma.roomType.findUnique({ where: { id } });
    if (!existing) throw notFoundError('Room type');

    const { images, code, amenities, ...rest } = input;

    if (rest.name && rest.name !== existing.name) {
      const clash = await prisma.roomType.findUnique({ where: { name: rest.name } });
      if (clash)
        throw new ApiError(409, 'That room type already exists', 'ROOM_TYPE_ALREADY_EXISTS');
    }
    if (code && code !== existing.code) await assertCodeFree(code, id);

    const type = await prisma.roomType.update({
      where: { id },
      data: {
        ...rest,
        ...(code ? { code } : {}),
        ...(amenities ? { amenities: await amenityService.resolveKeys(amenities, userId) } : {}),
      },
    });

    // Only touch the gallery when the key was sent, so a partial update cannot wipe it.
    if (images) await syncImages(id, images);

    await auditService.record({
      userId,
      action: AuditAction.UPDATE,
      entity: AuditEntity.ROOM_TYPE,
      entityId: id,
      summary: `Room type "${existing.name}" updated`,
      before: { basePrice: existing.basePrice.toString(), capacity: existing.capacity },
      after: { basePrice: type.basePrice.toString(), capacity: type.capacity },
    });

    return this.findById(id);
  },

  // Soft delete only. Availability derives from the type's flag, so its rooms stop being
  // bookable without touching each room's own active state.
  async setActive(id: number, active: boolean, userId: number) {
    const existing = await prisma.roomType.findUnique({ where: { id } });
    if (!existing) throw notFoundError('Room type');

    await prisma.roomType.update({ where: { id }, data: { active } });

    await auditService.record({
      userId,
      action: AuditAction.STATUS_CHANGE,
      entity: AuditEntity.ROOM_TYPE,
      entityId: id,
      summary: `Room type "${existing.name}" ${active ? 'activated' : 'deactivated'}`,
      before: { active: existing.active },
      after: { active },
    });

    return this.findById(id);
  },

  async addImages(id: number, files: Express.Multer.File[], userId: number) {
    const existing = await prisma.roomType.findUnique({ where: { id } });
    if (!existing) throw notFoundError('Room type');
    if (!files.length) throw new ApiError(400, 'No images uploaded', 'VALIDATION_ERROR');

    const last = await prisma.roomTypeImage.findFirst({
      where: { roomTypeId: id },
      orderBy: { position: 'desc' },
    });
    let position = (last?.position ?? -1) + 1;

    for (const file of files) {
      const asset = await uploadService.uploadImage(file.buffer, 'room-types');
      await prisma.roomTypeImage.create({
        data: {
          roomTypeId: id,
          url: asset.url,
          publicId: asset.publicId,
          position,
          // The first image a type ever gets becomes its cover.
          isCover: position === 0,
        },
      });
      position += 1;
    }

    await auditService.record({
      userId,
      action: AuditAction.UPDATE,
      entity: AuditEntity.ROOM_TYPE,
      entityId: id,
      summary: `${files.length} image(s) added to room type ${id}`,
    });

    return this.findById(id);
  },

  async removeImage(id: number, imageId: number, userId: number) {
    const image = await prisma.roomTypeImage.findFirst({ where: { id: imageId, roomTypeId: id } });
    if (!image) throw notFoundError('Image');

    await prisma.roomTypeImage.delete({ where: { id: imageId } });
    if (image.publicId)
      await uploadService
        .destroy(image.publicId)
        .catch((e) => logger.error('Cloudinary delete', e));

    // Never leave a type without a cover.
    if (image.isCover) {
      const next = await prisma.roomTypeImage.findFirst({
        where: { roomTypeId: id },
        orderBy: { position: 'asc' },
      });
      if (next)
        await prisma.roomTypeImage.update({ where: { id: next.id }, data: { isCover: true } });
    }

    await auditService.record({
      userId,
      action: AuditAction.DELETE,
      entity: AuditEntity.ROOM_TYPE,
      entityId: id,
      summary: `Image ${imageId} removed from room type ${id}`,
    });

    return this.findById(id);
  },

  async reorderImages(id: number, imageIds: number[]) {
    const images = await prisma.roomTypeImage.findMany({ where: { roomTypeId: id } });
    const owned = new Set(images.map((i) => i.id));

    if (imageIds.length !== images.length || imageIds.some((iid) => !owned.has(iid)))
      throw new ApiError(400, 'Send every image id for this type exactly once', 'INVALID_ORDER');

    await prisma.$transaction(
      imageIds.map((iid, index) =>
        prisma.roomTypeImage.update({
          where: { id: iid },
          data: { position: index, isCover: index === 0 },
        }),
      ),
    );

    return this.findById(id);
  },
};
