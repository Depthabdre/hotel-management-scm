import { z } from 'zod';
import { RoomStatus } from '@prisma/client';

const MAX_STAY_NIGHTS = 365;

// Price, capacity, amenities and description live on the room type now.
export const createRoomSchema = z.object({
  number: z.string().min(1, 'Room number is required'),
  floor: z.coerce.number().int(),
  roomTypeId: z.coerce.number().int().positive('Room type is required'),
  status: z
    .enum([RoomStatus.AVAILABLE, RoomStatus.MAINTENANCE, RoomStatus.OUT_OF_ORDER])
    .default(RoomStatus.AVAILABLE),
});

export const ListRoomsQuerySchema = z.object({
  roomTypeId: z.coerce.number().int().positive().optional(),
  status: z.enum(RoomStatus).optional(),
  floor: z.coerce.number().int().optional(),
  search: z.string().trim().min(1).optional(),
  includeInactive: z.stringbool().default(false),
  page: z.coerce.number().int().positive().max(100).default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

export const availabilityQuerySchema = z
  .object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    roomTypeId: z.coerce.number().int().positive().optional(),
    capacity: z.coerce.number().int().positive().optional(),
    page: z.coerce.number().int().positive().max(100).default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
  })
  .refine((d) => !!d.from === !!d.to, {
    message: 'from and to must be provided together',
    path: ['from'],
  })
  .refine((d) => (d.from && d.to ? d.to > d.from : true), {
    message: 'to must be after from',
    path: ['to'],
  });

export const priceQuerySchema = z
  .object({
    from: z.coerce.date(),
    to: z.coerce.date(),
  })
  .refine((d) => d.to > d.from, {
    message: 'to must be after from',
    path: ['to'],
  })
  .refine(
    (d) => {
      let diff = d.to.getTime() - d.from.getTime();
      diff = diff / (1000 * 60 * 60 * 24);
      return diff < MAX_STAY_NIGHTS;
    },
    {
      message: `Stay length cannot exceed ${MAX_STAY_NIGHTS} nights`,
      path: ['to'],
    },
  );

// Update may set any status, unlike create which cannot open a room as already occupied.
export const updateRoomSchema = createRoomSchema.partial().extend({
  status: z.enum(RoomStatus).optional(),
});

export type PriceQuery = z.infer<typeof priceQuerySchema>;
export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type UpdateRoomInput = z.infer<typeof updateRoomSchema>;
export type ListRoomsQuery = z.infer<typeof ListRoomsQuerySchema>;
export type availabilityQuery = z.infer<typeof availabilityQuerySchema>;
