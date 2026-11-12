// frontend/src/lib/api/room-types.api.ts
import { api } from './axios.instance';
import {
  RoomTypeListResponse,
  RoomTypeResponse,
  CreateRoomTypePayload,
  UpdateRoomTypePayload,
  RoomTypeFilters,
  UploadImageResponse,
  AmenityListResponse,
} from '@/types/room-types';

const BASE_URL = '/api/v1/room-types';
const UPLOAD_URL = '/api/v1/upload/image';

export const roomTypesApi = {
  // 1. List all room types (filtered & paginated)
  getRoomTypes: async (filters: RoomTypeFilters = {}): Promise<RoomTypeListResponse> => {
    const { data } = await api.get<RoomTypeListResponse>(BASE_URL, { params: filters });
    return data;
  },

  // 2. Get single room type by ID or Code
  getRoomTypeById: async (idOrCode: number | string): Promise<RoomTypeResponse> => {
    const { data } = await api.get<RoomTypeResponse>(`${BASE_URL}/${idOrCode}`);
    return data;
  },

  // 3. Create a new room type
  createRoomType: async (payload: CreateRoomTypePayload): Promise<RoomTypeResponse> => {
    const { data } = await api.post<RoomTypeResponse>(BASE_URL, payload);
    return data;
  },

  // 4. Update an existing room type
  updateRoomType: async (id: number, payload: UpdateRoomTypePayload): Promise<RoomTypeResponse> => {
    const { data } = await api.patch<RoomTypeResponse>(`${BASE_URL}/${id}`, payload);
    return data;
  },

  // 5. Deactivate room type (soft delete)
  deactivateRoomType: async (id: number): Promise<RoomTypeResponse> => {
    const { data } = await api.delete<RoomTypeResponse>(`${BASE_URL}/${id}`);
    return data;
  },

  // 6. Reactivate room type
  activateRoomType: async (id: number): Promise<RoomTypeResponse> => {
    const { data } = await api.post<RoomTypeResponse>(`${BASE_URL}/${id}/activate`);
    return data;
  },

  // 7. Get live amenity catalogue
  getAmenities: async (filters: { search?: string; includeInactive?: boolean } = {}): Promise<AmenityListResponse> => {
    const { data } = await api.get<AmenityListResponse>(`${BASE_URL}/amenities`, { params: filters });
    return data;
  },

  // 8. Upload Room Photo to server
  uploadImage: async (file: File): Promise<UploadImageResponse> => {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await api.post<UploadImageResponse>(UPLOAD_URL, formData, {
      params: { folder: 'room-types' },
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data;
  },

  // 9. Get public room types catalogue (unauthenticated)
  getPublicRoomTypes: async (): Promise<RoomTypeListResponse> => {
    const { data } = await api.get<RoomTypeListResponse>('/api/v1/public/room-types');
    return data;
  },
};
