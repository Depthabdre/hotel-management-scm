import { z } from 'zod';

const stayDates = {
  from: z.coerce.date(),
  to: z.coerce.date(),
};

const notInPast = (d: { from: Date }) => {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return d.from >= today;
};

export const publicAvailabilityQuerySchema = z
  .object({
    ...stayDates,
    roomTypeId: z.coerce.number().int().positive().optional(),
    adults: z.coerce.number().int().positive().max(10).default(1),
    children: z.coerce.number().int().min(0).max(10).default(0),
  })
  .refine((d) => d.to > d.from, { message: 'to must be after from', path: ['to'] })
  .refine(notInPast, { message: 'from cannot be in the past', path: ['from'] });

export const createBookingSchema = z
  .object({
    ...stayDates,
    roomId: z.coerce.number().int().positive(),
    adults: z.coerce.number().int().positive().max(10).default(1),
    children: z.coerce.number().int().min(0).max(10).default(0),
    fullName: z.string().trim().min(2, 'Full name is required').max(120),
    phone: z.string().trim().min(7, 'Phone is required').max(20),
    email: z
      .email('Invalid email address')
      .optional()
      .or(z.literal('').transform(() => undefined)),
    notes: z.string().trim().max(500).optional(),
    initData: z.string().optional(),
    // Telegram pays in the chat with a native invoice; chapa opens a hosted checkout page.
    paymentMethod: z.enum(['telegram', 'chapa']).optional(),
  })
  .refine((d) => d.to > d.from, { message: 'to must be after from', path: ['to'] })
  .refine(notInPast, { message: 'from cannot be in the past', path: ['from'] });

export type PublicAvailabilityQuery = z.infer<typeof publicAvailabilityQuerySchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
