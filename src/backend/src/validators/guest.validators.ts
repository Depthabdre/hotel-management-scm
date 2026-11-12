import { z } from 'zod';
import { IdType } from '@prisma/client';

const guestFields = z.object({
  fullName: z.string().min(1, 'Full name is required'),
  phone: z.string().min(1, 'Phone is required'),
  email: z.email().optional(),
  nationality: z.string().optional(),
  idType: z.enum(IdType).optional(),
  idCode: z.string().optional(),
});

export const createGuestSchema = guestFields.refine(
  (d) => (d.idType == null) === (d.idCode == null),
  { message: 'idType and idCode must be provided together', path: ['idCode'] },
);

export const listGuestsQuerySchema = z
  .object({
    search: z.string().optional(),
    excludeReserved: z.stringbool().default(false),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
  })
  .refine((d) => (d.from == null) === (d.to == null), {
    message: 'from and to must be provided together',
    path: ['to'],
  })
  .refine((d) => (d.from && d.to ? d.to > d.from : true), {
    message: 'to must be after from',
    path: ['to'],
  });

export const updateGuestSchema = guestFields
  .partial()
  .refine((d) => (d.idType == null) === (d.idCode == null), {
    message: 'idType and idCode must be provided together',
    path: ['idCode'],
  });

export const captureIdSchema = z.object({
  idType: z.enum(IdType),
  idCode: z.string().min(1, 'ID code is required'),
});

export type CaptureIdInput = z.infer<typeof captureIdSchema>;
export type UpdateGuestInput = z.infer<typeof updateGuestSchema>;
export type ListGuestsQuery = z.infer<typeof listGuestsQuerySchema>;
export type CreateGuestInput = z.infer<typeof createGuestSchema>;
