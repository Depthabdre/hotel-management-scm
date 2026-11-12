// frontend/src/lib/api/guests.api.ts
import { api } from './axios.instance';
import {
  GuestListResponse,
  SingleGuestResponse,
  CreateGuestPayload,
  UpdateGuestPayload,
  IdPhotoResponse
} from '@/types/guests';

const BASE_URL = '/api/v1/guests';

export interface GuestFilters {
  search?: string;
  page?: number;
  limit?: number;
  excludeReserved?: boolean;
  from?: string;
  to?: string;
}

export const guestsApi = {
  // 1. List & Search guests (with pagination)
  getGuests: async (filters: GuestFilters = {}): Promise<GuestListResponse> => {
    const { data } = await api.get<GuestListResponse>(BASE_URL, { params: filters });
    return data;
  },

  // 2. Get single guest by ID
  getGuestById: async (id: number): Promise<SingleGuestResponse> => {
    const { data } = await api.get<SingleGuestResponse>(`${BASE_URL}/${id}`);
    return data;
  },

  // 3. Create a new guest profile
  createGuest: async (payload: CreateGuestPayload): Promise<SingleGuestResponse> => {
    const { data } = await api.post<SingleGuestResponse>(BASE_URL, payload);
    return data;
  },

  // 4. Update an existing guest profile (Partial)
  updateGuest: async (id: number, payload: UpdateGuestPayload): Promise<SingleGuestResponse> => {
    const { data } = await api.patch<SingleGuestResponse>(`${BASE_URL}/${id}`, payload);
    return data;
  },

  // 5. Upload guest ID document
  uploadGuestIdPhoto: async (id: number, formData: FormData): Promise<IdPhotoResponse> => {
    const { data } = await api.post<IdPhotoResponse>(`${BASE_URL}/${id}/id-photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
};