import { FolioCategory, PaymentMethod, ReservationSource, ReservationStatus } from '@prisma/client';
import z from 'zod';

export const CreateReservationSchema = z
  .object({
    checkIn: z.coerce.date(),
    checkOut: z.coerce.date(),
    roomId: z.number().int(),
    guestId: z.number().int(),
    adults: z.number().int().min(1).default(1),
    children: z.number().int().min(0).default(0),
    source: z.enum(ReservationSource).default(ReservationSource.WALK_IN),
    notes: z.string().optional(),
  })
  .refine((data) => data.checkOut > data.checkIn, {
    message: 'checkOut must be after checkIn',
    path: ['checkOut'],
  });

// Accepts one status, repeated params, or a comma-separated list; normalizes to an array.
const reservationStatusFilter = z.preprocess(
  (v) => {
    if (v === undefined) return undefined;
    const items = (Array.isArray(v) ? v : [v])
      .flatMap((s) => (typeof s === 'string' ? s.split(',') : [s]))
      .map((s) => (typeof s === 'string' ? s.trim() : s))
      .filter((s) => s !== '');
    return items.length ? items : undefined;
  },
  z.array(z.enum(ReservationStatus)).optional(),
);

export const listReservationsQuerySchema = z.object({
  status: reservationStatusFilter,
  source: z.enum(ReservationSource).optional(),
  roomId: z.coerce.number().int().positive().optional(),
  guestId: z.coerce.number().int().positive().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  hasUnbilledItems: z.stringbool().optional(),
  search: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

const updatableReservationFields = z.object({
  checkIn: z.coerce.date(),
  checkOut: z.coerce.date(),
  roomId: z.number().int(),
  adults: z.number().int().min(1),
  children: z.number().int().min(0),
  notes: z.string().optional(),
});

export const updateReservationSchema = updatableReservationFields
  .partial()
  .refine((d) => (d.checkIn && d.checkOut ? d.checkOut > d.checkIn : true), {
    message: 'checkOut must be after checkIn',
    path: ['checkOut'],
  });

export const updateReservationStatusSchema = z.object({
  status: z.enum(ReservationStatus),
  note: z.string().optional(),
});

const folioItemInput = z
  .object({
    description: z.string().min(1, 'Description is required'),
    category: z.enum(FolioCategory).exclude([FolioCategory.ROOM]).default(FolioCategory.OTHER),
    quantity: z.coerce.number().int().positive().optional(),
    unitPrice: z.coerce.number().positive().optional(),
    amount: z.coerce.number().positive().optional(),
  })
  .refine(
    (i) => i.amount !== undefined || (i.quantity !== undefined && i.unitPrice !== undefined),
    {
      message: 'Provide amount, or both quantity and unitPrice',
      path: ['amount'],
    },
  );

export const addFolioItemsSchema = z.object({
  items: z.array(folioItemInput).min(1, 'At least one item is required'),
});

// Payment is optional: a fully prepaid or comped stay finalizes with no payment.
export const finalizeCheckoutSchema = z.object({
  payment: z
    .object({
      amount: z.coerce.number().positive('Amount must be positive'),
      method: z.enum(PaymentMethod),
      reference: z.string().optional(),
    })
    .optional(),
});

export const prepaymentSchema = z.object({
  amount: z.coerce.number().positive('Amount must be positive'),
  method: z.enum(PaymentMethod),
  reference: z.string().optional(),
});

export type PrepaymentInput = z.infer<typeof prepaymentSchema>;

export const extendReservationSchema = z.object({
  checkOut: z.coerce.date(),
});

export type ExtendReservationInput = z.infer<typeof extendReservationSchema>;
export type FinalizeCheckoutInput = z.infer<typeof finalizeCheckoutSchema>;
export type AddFolioItemsInput = z.infer<typeof addFolioItemsSchema>;
export type UpdateReservationInput = z.infer<typeof updateReservationSchema>;
export type CreateReservationInput = z.infer<typeof CreateReservationSchema>;
export type ListReservationsQuery = z.infer<typeof listReservationsQuerySchema>;
export type UpdateReservationStatusInput = z.infer<typeof updateReservationStatusSchema>;
