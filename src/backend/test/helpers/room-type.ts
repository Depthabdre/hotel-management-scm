import { prisma } from '../../src/prisma/client';

const toCode = (name: string) =>
  name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

/** Mirrors the seed, so a fixture asking for "Deluxe" gets the price the suites expect. */
const DEFAULTS: Record<string, { basePrice: number; capacity: number }> = {
  Single: { basePrice: 1500, capacity: 1 },
  Double: { basePrice: 2500, capacity: 2 },
  Twin: { basePrice: 2800, capacity: 2 },
  Deluxe: { basePrice: 4000, capacity: 2 },
  Suite: { basePrice: 6000, capacity: 3 },
  Family: { basePrice: 5000, capacity: 4 },
};

/**
 * Rooms need a type now, and types are shared rows rather than an enum. Upserting on both create
 * and update means a type left inactive or zero priced by an earlier run cannot leak forward.
 */
export async function ensureRoomType(
  name: string,
  overrides: { basePrice?: number; capacity?: number; amenities?: string[] } = {},
) {
  const base = DEFAULTS[name] ?? { basePrice: 1000, capacity: 2 };
  const data = {
    basePrice: overrides.basePrice ?? base.basePrice,
    capacity: overrides.capacity ?? base.capacity,
    amenities: overrides.amenities ?? [],
  };

  return prisma.roomType.upsert({
    where: { name },
    update: { ...data, active: true },
    create: { name, code: toCode(name), ...data },
  });
}

/** The id alone, which is all most fixtures need. */
export async function roomTypeId(name = 'Test Type', overrides = {}) {
  const type = await ensureRoomType(name, overrides);
  return type.id;
}
