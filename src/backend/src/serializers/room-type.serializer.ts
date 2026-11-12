import { Amenity, Prisma, RoomType, RoomTypeImage, SeasonalPrice } from '@prisma/client';

const money = (value: Prisma.Decimal) => value.toFixed(2);
const isoDate = (value: Date) => value.toISOString().slice(0, 10);

// An amenity typed before the catalogue knew about it still needs something to render.
const FALLBACK_ICON = 'check';

export type RoomTypeRecord = RoomType & {
  images: RoomTypeImage[];
  _count?: { rooms: number };
};

export function serializeRoomType(
  type: RoomTypeRecord,
  catalogue: Map<string, Amenity>,
  seasonal?: SeasonalPrice | null,
) {
  const images = [...type.images].sort((a, b) => a.position - b.position);
  const cover = images.find((i) => i.isCover) ?? images[0] ?? null;

  return {
    id: type.id,
    name: type.name,
    code: type.code,
    capacity: type.capacity,
    basePrice: money(type.basePrice),
    currentPrice: money(seasonal?.rate ?? type.basePrice),
    isSeasonalPricingApplied: Boolean(seasonal),
    activeSeasonalPrice: seasonal
      ? {
          id: seasonal.id,
          name: seasonal.name,
          rate: money(seasonal.rate),
          startDate: isoDate(seasonal.startDate),
          endDate: isoDate(seasonal.endDate),
        }
      : null,
    description: type.description,
    amenities: type.amenities.map((key) => ({
      key,
      label: catalogue.get(key)?.label ?? key,
      icon: catalogue.get(key)?.icon ?? FALLBACK_ICON,
    })),
    coverImage: cover?.url ?? null,
    images: images.map((image) => ({
      id: image.id,
      url: image.url,
      caption: image.caption,
      isCover: image.id === cover?.id,
      position: image.position,
    })),
    roomsCount: type._count?.rooms ?? 0,
    active: type.active,
    createdAt: type.createdAt,
    updatedAt: type.updatedAt,
  };
}
