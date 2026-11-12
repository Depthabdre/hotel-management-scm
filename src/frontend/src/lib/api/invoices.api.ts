// frontend/src/lib/api/invoices.api.ts
import { api } from './axios.instance';
import {
  InvoiceResponse,
  InvoiceListResponse,
  GenerateInvoicePayload,
  RecordPaymentPayload,
  InvoiceStatus,
} from '@/types/invoices';

const BASE_URL = '/api/v1/invoices';

export interface InvoiceFilters {
  reservationId?: number;
  status?: InvoiceStatus;
  search?: string;
  page?: number;
  limit?: number;
}

export const invoicesApi = {
  generateInvoice: async (payload: GenerateInvoicePayload): Promise<InvoiceResponse> => {
    const { data } = await api.post<InvoiceResponse>(BASE_URL, payload);
    return data;
  },

  getInvoices: async (filters: InvoiceFilters = {}): Promise<InvoiceListResponse> => {
    const { data } = await api.get<InvoiceListResponse>(BASE_URL, { params: filters });
    return data;
  },

  getInvoiceById: async (id: number): Promise<InvoiceResponse> => {
    const { data } = await api.get<InvoiceResponse>(`${BASE_URL}/${id}`);
    return data;
  },

  recordPayment: async (id: number, payload: RecordPaymentPayload): Promise<InvoiceResponse> => {
    const { data } = await api.post<InvoiceResponse>(`${BASE_URL}/${id}/payments`, payload);
    return data;
  },

  downloadInvoicePdf: async (id: number): Promise<void> => {
    const { data } = await api.get(`${BASE_URL}/${id}/pdf`, { responseType: 'blob' });
    const url = URL.createObjectURL(data);
    window.open(url, '_blank');
  },

  voidInvoice: async (id: number): Promise<InvoiceResponse> => {
    const { data } = await api.patch<InvoiceResponse>(`${BASE_URL}/${id}/void`);
    return data;
  },
};