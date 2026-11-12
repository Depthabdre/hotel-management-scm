import { z } from "zod";
import { RoomType, RoomStatus, RoomTypeSummary } from "@/types/rooms";
import { RoomTypeItem } from '@/types/room-types';

export const ROOM_TYPES: RoomType[] = [
  'SINGLE',
  'DOUBLE',
  'TWIN',
  'SUITE',
  'DELUXE',
  'FAMILY',
  'STANDARD',
];

export const ROOM_STATUSES: RoomStatus[] = [
  'AVAILABLE',
  'OCCUPIED',
  'CLEANING',
  'MAINTENANCE',
  'OUT_OF_ORDER',
];

export const roomSchema = z.object({
  number: z
    .string()
    .min(1, "Please enter a room number")
    .max(10, "Keep it under 10 characters"),
  floor: z
    .number({ invalid_type_error: "Please enter a valid floor number" })
    .int("Please enter a whole number")
    .min(1, "Floor must be 1 or higher"),
  roomTypeId: z
    .number({ invalid_type_error: "Please select a room type" })
    .int()
    .positive("Please select a room type"),
  basePrice: z
    .coerce
    .number({ invalid_type_error: "Please enter a valid base price" })
    .positive("Base price must be greater than 0"),
  amenities: z
    .array(z.string())
    .default([]),
  status: z
    .enum(['AVAILABLE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE', 'OUT_OF_ORDER'] as const)
    .default('AVAILABLE'),
});

export type RoomFormData = z.infer<typeof roomSchema>;

export const DEFAULT_ROOM_TYPE_CAPACITY: Record<RoomType, number> = {
  SINGLE: 1,
  DOUBLE: 2,
  TWIN: 2,
  STANDARD: 2,
  DELUXE: 2,
  SUITE: 4,
  FAMILY: 4,
};

export function getRoomMaxOccupancy(
  room?: { maxOccupancy?: number | string | null; type?: RoomType | string | RoomTypeItem | RoomTypeSummary | null } | null
): number {
  if (room && typeof room.type === 'object' && room.type !== null && 'capacity' in room.type) {
    const cap = Number((room.type as RoomTypeItem).capacity);
    if (cap > 0) return cap;
  }
  if (room?.maxOccupancy && Number(room.maxOccupancy) > 0) {
    return Number(room.maxOccupancy);
  }
  if (room?.type) {
    const typeStr = typeof room.type === 'object' ? (room.type as RoomTypeItem).name || (room.type as RoomTypeItem).code : String(room.type);
    const typeUpper = (typeStr || '').toUpperCase() as RoomType;
    if (DEFAULT_ROOM_TYPE_CAPACITY[typeUpper] !== undefined) {
      return DEFAULT_ROOM_TYPE_CAPACITY[typeUpper];
    }
  }
  return 2;
}
