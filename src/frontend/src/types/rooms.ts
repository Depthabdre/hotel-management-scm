// frontend/src/types/rooms.ts
import { RoomTypeItem } from './room-types';

export type RoomType = 'SINGLE' | 'DOUBLE' | 'TWIN' | 'SUITE' | 'DELUXE' | 'FAMILY' | 'STANDARD';

export type RoomStatus = 'AVAILABLE' | 'OCCUPIED' | 'CLEANING' | 'MAINTENANCE' | 'OUT_OF_ORDER';

export interface RoomAmenity {
  key: string;
  label: string;
  icon: string;
}

export interface RoomTypeSummary {
  id: number;
  name: string;
  code: string;
  capacity: number;
  description?: string | null;
  active: boolean;
  fromPrice?: string | null;
  currentPrice?: string | null;
  basePrice?: string | null;
  coverImage?: string | null;
  images?: Array<{ id?: number | string; url: string; isCover?: boolean; caption?: string | null }>;
}

export interface Room {
  id: number;
  number: string;
  floor: number;
  status: RoomStatus;
  basePrice?: string;
  currentPrice?: string;
  isSeasonalPricingApplied?: boolean;
  activeSeasonalPrice?: {
    id: number;
    name: string;
    rate: string;
    startDate: string;
    endDate: string;
  } | null;
  amenities?: Array<RoomAmenity | string>;
  coverImage?: string | null;
  type: RoomTypeItem | RoomTypeSummary | string;
  active: boolean;
  createdAt: string;
  updatedAt: string;

  // Optional backward-compatibility accessors
  roomTypeId?: number;
  baseRate?: string;
  maxOccupancy?: number;
  description?: string;
}

// --- Request Payloads ---
export interface CreateRoomPayload {
  number: string;
  floor: number;
  roomTypeId: number;
  basePrice: number | string;
  amenities?: string[];
  status?: RoomStatus;
}

export type UpdateRoomPayload = Partial<CreateRoomPayload>;

export interface UpdateRoomStatusPayload {
  status: RoomStatus;
}

// --- Feature-Scoped Response Envelopes ---
export interface RoomListResponse {
  status: 'success';
  message: string;
  data: Room[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface RoomStats {
  available: number;
  occupied: number;
  cleaning: number;
  maintenance: number;
  outOfOrder: number;
  total: number;
}

export interface RoomStatsResponse {
  status: 'success';
  data: RoomStats;
}

export interface RoomResponse {
  status: 'success';
  message?: string;
  data: Room;
}