// frontend/src/types/room-types.ts

export interface RoomTypeImage {
  id?: number | string;
  url: string;
  isCover?: boolean;
  caption?: string | null;
  publicId?: string | null;
  position?: number;
}

export interface SeasonalPriceSummary {
  id: number;
  name: string;
  rate: string;
  startDate: string;
  endDate: string;
}

export interface RoomTypeAmenity {
  id?: number;
  key: string;
  label: string;
  icon?: string;
  active?: boolean;
}

export interface RoomTypeItem {
  id: number;
  name: string;
  code: string;
  capacity: number;
  fromPrice?: string | null;
  currentPrice?: string | null;
  basePrice?: string | null;
  isSeasonalPricingApplied: boolean;
  activeSeasonalPrice?: SeasonalPriceSummary | null;
  description: string;
  amenities: Array<string | RoomTypeAmenity>;
  coverImage: string | null;
  images: RoomTypeImage[];
  roomsCount: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRoomTypePayload {
  name: string;
  code?: string;
  capacity: number;
  description?: string;
  coverImage?: string;
  images?: Array<{
    id?: number | string;
    url: string;
    isCover?: boolean;
    caption?: string | null;
    publicId?: string | null;
  }>;
  active?: boolean;
  // Optional for legacy backward compatibility
  basePrice?: string | number;
  amenities?: string[];
}

export type UpdateRoomTypePayload = Partial<CreateRoomTypePayload>;

export interface RoomTypeListResponse {
  status: 'success';
  message?: string;
  data: RoomTypeItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface RoomTypeResponse {
  status: 'success';
  message?: string;
  data: RoomTypeItem;
}

export interface AmenityItem {
  id: number;
  key: string;
  label: string;
  icon: string;
  active: boolean;
}

export interface AmenityListResponse {
  status: 'success';
  message?: string;
  data: AmenityItem[];
}

export interface UploadImageResponse {
  status: 'success';
  message?: string;
  data: {
    url: string;
    publicId?: string;
    width?: number;
    height?: number;
    format?: string;
    bytes?: number;
  };
}

export interface RoomTypeFilters {
  search?: string;
  includeInactive?: boolean;
  page?: number;
  limit?: number;
}
