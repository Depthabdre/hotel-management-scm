import z from 'zod';
import { PaymentMethod } from '@prisma/client';
import { InvoiceStatus } from '@prisma/client';

export const generateInvoiceSchema = z.object({
  reservationId: z.number().int().positive(),
  folioItemIds: z.array(z.number().int().positive()).min(1).optional(),
  billedTo: z.string().min(1).optional(),
});

export const listInvoicesQuerySchema = z.object({
  reservationId: z.coerce.number().int().positive().optional(),
  status: z.enum(InvoiceStatus).optional(),
  search: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

export const recordPaymentSchema = z.object({
  amount: z.coerce.number().positive('Amount must be positive'),
  method: z.enum(PaymentMethod),
  reference: z.string().optional(),
});

export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type ListInvoicesQuery = z.infer<typeof listInvoicesQuerySchema>;
export type GenerateInvoiceInput = z.infer<typeof generateInvoiceSchema>;
