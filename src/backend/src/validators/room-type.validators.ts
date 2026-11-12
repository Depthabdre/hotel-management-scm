import { z } from 'zod';

const code = z
  .string()
  .trim()
  .min(2)
  .max(40)
  .transform((v) =>
    v
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, ''),
  );

/**
 * A form sends "" for an input nobody filled in, which is not the same as a value. Treat it as
 * clearing the field rather than failing a length check.
 */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v === undefined ? undefined : v || null));

const imageInput = z.object({
  url: z
    .url('Image url is not a valid url')
    .refine((v) => v.startsWith('https://'), 'Image url must be https'),
  // Authoritative when the upload endpoint handed it over; derived from the url otherwise.
  publicId: optionalText(200),
  caption: optionalText(200),
  isCover: z.boolean().optional(),
});

export const createRoomTypeSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(60),
  code: code.optional(),
  description: optionalText(1000),
  basePrice: z.coerce.number().positive('Base price must be positive'),
  capacity: z.coerce.number().int().positive('Capacity must be positive'),
  // Free text is accepted; anything new joins the catalogue under a derived key.
  amenities: z.array(z.string().trim().min(1)).default([]),
  images: z.array(imageInput).max(20).optional(),
});

export const updateRoomTypeSchema = createRoomTypeSchema.partial().extend({
  active: z.boolean().optional(),
});

export const listRoomTypesQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  includeInactive: z.stringbool().default(false),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

export const reorderImagesSchema = z.object({
  imageIds: z.array(z.coerce.number().int().positive()).min(1, 'At least one image is required'),
});

export const createAmenitySchema = z.object({
  label: z.string().trim().min(2, 'Label is required').max(40),
  icon: z.string().trim().min(1, 'Icon is required').max(40),
});

export const listAmenitiesQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  includeInactive: z.stringbool().default(false),
});

export const uploadImageQuerySchema = z.object({
  folder: z.enum(['room-types', 'hotel']).default('room-types'),
});

export type ImageInput = z.infer<typeof imageInput>;
export type CreateRoomTypeInput = z.infer<typeof createRoomTypeSchema>;
export type UpdateRoomTypeInput = z.infer<typeof updateRoomTypeSchema>;
export type ListRoomTypesQuery = z.infer<typeof listRoomTypesQuerySchema>;
export type ReorderImagesInput = z.infer<typeof reorderImagesSchema>;
export type CreateAmenityInput = z.infer<typeof createAmenitySchema>;
export type ListAmenitiesQuery = z.infer<typeof listAmenitiesQuerySchema>;
export type UploadImageQuery = z.infer<typeof uploadImageQuerySchema>;
