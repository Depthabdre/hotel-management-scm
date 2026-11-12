// frontend/src/types/invoices.ts
import { FolioCategory } from './folio';

export type InvoiceStatus = 'ISSUED' | 'PARTIALLY_PAID' | 'PAID' | 'VOID';
export type PaymentMethod = 'CASH' | 'CARD_POS' | 'TELEBIRR' | 'BANK_TRANSFER' | 'CHAPA';
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

export interface InvoiceGuest {
  id: number;
  fullName: string;
}

export interface InvoiceItem {
  id: number;
  description: string;
  category: FolioCategory;
  amount: string;
}

export interface Payment {
  id: number;
  amount: string;
  method: PaymentMethod;
  status: PaymentStatus;
  reference: string | null;
  createdAt: string;
}

export interface Invoice {
  id: number;
  number: string;
  folioId: number;
  reservationId: number;
  billedTo: string;
  currency: string;
  subtotal: string;
  serviceCharge: string;
  vat: string;
  total: string;
  status: InvoiceStatus;
  pdfUrl: string | null;
  issuedById: number;
  issuedAt: string;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  amountPaid: string;
  balance: string;
  guest: InvoiceGuest;
  items: InvoiceItem[];
  payments: Payment[];
}

export interface GenerateInvoicePayload {
  reservationId: number;
  folioItemIds?: number[];
  billedTo?: string;
}

export interface RecordPaymentPayload {
  amount: number | string;
  method: PaymentMethod;
  reference?: string;
}

export interface InvoiceListResponse {
  status: 'success';
  message: string;
  data: Invoice[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface InvoiceResponse {
  status: 'success';
  message: string;
  data: Invoice;
}