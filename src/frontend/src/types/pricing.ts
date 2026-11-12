// frontend/src/types/pricing.ts
import { RoomType } from './rooms';
import { RoomTypeItem } from './room-types';

export interface SeasonalPrice {
  id: number;
  roomTypeId?: number | null;
  roomType?: {
    id: number;
    name: string;
    code: string;
    basePrice?: string;
  } | null;
  type?: RoomType | RoomTypeItem | null;
  name: string;
  startDate: string;
  endDate: string;
  rate: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

// --- Request Payloads ---
export interface CreateSeasonalPricePayload {
  roomTypeId?: number | null;
  type?: RoomType | null;
  name: string;
  startDate: string;
  endDate: string;
  rate: string | number;
}

export type UpdateSeasonalPricePayload = Partial<CreateSeasonalPricePayload>;

// --- Feature-Scoped Response Envelopes ---
export interface SeasonalPriceListResponse {
  status: 'success';
  data: SeasonalPrice[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface SeasonalPriceResponse {
  status: 'success';
  message?: string;
  data: SeasonalPrice;
}

// --- Price Preview Types ---
export interface PriceBreakdownDay {
  date: string;
  rate: string;
  source: 'base' | 'seasonal';
  seasonalPriceId?: number;
}

export interface PricePreview {
  roomId: number;
  type: RoomType;
  from: string;
  to: string;
  nights: number;
  total: string;
  breakdown: PriceBreakdownDay[];
}

export interface PricePreviewResponse {
  status: 'success';
  data: PricePreview;
}