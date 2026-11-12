// frontend/src/lib/api/pricing.api.ts
import { api } from './axios.instance';
import { 
  SeasonalPriceResponse, 
  SeasonalPriceListResponse, 
  CreateSeasonalPricePayload, 
  UpdateSeasonalPricePayload 
} from '@/types/pricing';

const BASE_URL = '/api/v1/settings/seasonal-prices';

export interface SeasonalPriceFilters {
  roomTypeId?: number | null;
  type?: string;
  search?: string;
  activeOnly?: boolean;
  page?: number;
  limit?: number;
}

export const pricingApi = {
  // 10. List seasonal prices (with filters & pagination)
  getSeasonalPrices: async (filters: SeasonalPriceFilters = {}): Promise<SeasonalPriceListResponse> => {
    const { data } = await api.get<SeasonalPriceListResponse>(BASE_URL, { params: filters });
    return data;
  },

  // 11. Get one seasonal price
  getSeasonalPriceById: async (id: number): Promise<SeasonalPriceResponse> => {
    const { data } = await api.get<SeasonalPriceResponse>(`${BASE_URL}/${id}`);
    return data;
  },

  // 9. Create seasonal price
  createSeasonalPrice: async (payload: CreateSeasonalPricePayload): Promise<SeasonalPriceResponse> => {
    const { data } = await api.post<SeasonalPriceResponse>(BASE_URL, payload);
    return data;
  },

  // 12. Update seasonal price (Partial update)
  updateSeasonalPrice: async (id: number, payload: UpdateSeasonalPricePayload): Promise<SeasonalPriceResponse> => {
    const { data } = await api.patch<SeasonalPriceResponse>(`${BASE_URL}/${id}`, payload);
    return data;
  },

  // 13. Delete seasonal price (Hard delete as per spec)
  deleteSeasonalPrice: async (id: number): Promise<void> => {
    await api.delete(`${BASE_URL}/${id}`);
  },
};