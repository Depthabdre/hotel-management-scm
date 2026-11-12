import { z } from 'zod';

const seasonalPriceFields = z.object({
  // Omit or send null to apply the price to every room type ("All").
  roomTypeId: z.coerce.number().int().positive().nullish(), // null means every type
  name: z.string().min(1, 'Name is required'),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  rate: z.coerce.number().positive('Rate must be positive'),
});

export const createSeasonalPriceSchema = seasonalPriceFields.refine(
  (d) => d.endDate > d.startDate,
  {
    message: 'endDate must be after startDate',
    path: ['endDate'],
  },
);

export const updateSeasonalPriceSchema = seasonalPriceFields
  .partial()
  .refine((d) => (d.startDate && d.endDate ? d.endDate > d.startDate : true), {
    message: 'endDate must be after startDate',
    path: ['endDate'],
  });

export const listSeasonalPricesQuerySchema = z.object({
  roomTypeId: z.coerce.number().int().positive().nullable().optional(),
  activeOnly: z.stringbool().default(false),
  search: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

export type CreateSeasonalPriceInput = z.infer<typeof createSeasonalPriceSchema>;
export type UpdateSeasonalPriceInput = z.infer<typeof updateSeasonalPriceSchema>;
export type ListSeasonalPricesQuery = z.infer<typeof listSeasonalPricesQuerySchema>;
