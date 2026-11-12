import { z } from 'zod';
import { PaymentMethod, InvoiceStatus } from '@/types/invoices';

export const INVOICE_STATUSES: InvoiceStatus[] = [
  'ISSUED',
  'PARTIALLY_PAID',
  'PAID',
  'VOID',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'CASH',
  'CARD_POS',
  'TELEBIRR',
  'BANK_TRANSFER',
  'CHAPA',
];

export const generateInvoiceSchema = z.object({
  reservationId: z
    .number({ required_error: 'Please select a reservation' })
    .int('Must be a whole number')
    .positive('Please select a valid reservation'),
  folioItemIds: z
    .array(z.number().int().positive())
    .optional(),
  billedTo: z
    .string()
    .min(2, 'Please enter at least 2 characters')
    .max(100, 'Keep it under 100 characters')
    .optional()
    .or(z.literal('')),
});

export const recordPaymentSchema = z.object({
  amount: z
    .number({ required_error: 'Please enter an amount' })
    .positive('Amount must be greater than 0'),
  method: z.enum(PAYMENT_METHODS as [PaymentMethod, ...PaymentMethod[]], {
    required_error: 'Please select a payment method',
    invalid_type_error: 'Please select a valid payment method',
  }),
  reference: z
    .string()
    .max(50, 'Reference is too long')
    .optional()
    .or(z.literal('')),
});

export type GenerateInvoiceFormData = z.infer<typeof generateInvoiceSchema>;
export type RecordPaymentFormData = z.infer<typeof recordPaymentSchema>;