// frontend/src/lib/api/rooms.api.ts
import { api } from './axios.instance';
import { 
  RoomResponse, 
  RoomListResponse, 
  CreateRoomPayload, 
  UpdateRoomPayload, 
  UpdateRoomStatusPayload,
  RoomStats,
  RoomStatsResponse
} from '@/types/rooms';
import { PricePreviewResponse } from '@/types/pricing';

const BASE_URL = '/api/v1/rooms';

export interface RoomFilters {
  status?: string;
  type?: string;
  search?: string;
  includeInactive?: boolean;
  page?: number;
  limit?: number;
}

export const roomsApi = {
  // 1. List rooms (with filters & pagination)
  getRooms: async (filters: RoomFilters = {}): Promise<RoomListResponse> => {
    const { data } = await api.get<RoomListResponse>(BASE_URL, { params: filters });
    return data;
  },

  // 2. Get single room
  getRoomById: async (id: number): Promise<RoomResponse> => {
    const { data } = await api.get<RoomResponse>(`${BASE_URL}/${id}`);
    return data;
  },

  // 3. List available rooms NOW (active=true, status=AVAILABLE)
  getAvailableRooms: async (): Promise<RoomListResponse> => {
    const { data } = await api.get<RoomListResponse>(`${BASE_URL}/availability`);
    return data;
  },

  // 4. Create room
  createRoom: async (payload: CreateRoomPayload): Promise<RoomResponse> => {
    const { data } = await api.post<RoomResponse>(BASE_URL, payload);
    return data;
  },

  // 5. Update room (Partial)
  updateRoom: async (id: number, payload: UpdateRoomPayload): Promise<RoomResponse> => {
    const { data } = await api.patch<RoomResponse>(`${BASE_URL}/${id}`, payload);
    return data;
  },

  // 6. Deactivate room (Soft Delete)
  deactivateRoom: async (id: number): Promise<RoomResponse> => {
    const { data } = await api.delete<RoomResponse>(`${BASE_URL}/${id}`);
    return data;
  },

  // 7. Update room status (Housekeeping / Front Desk)
  updateRoomStatus: async (id: number, payload: UpdateRoomStatusPayload): Promise<RoomResponse> => {
    const { data } = await api.patch<RoomResponse>(`${BASE_URL}/${id}/status`, payload);
    return data;
  },

  // 8. Price preview
  getPricePreview: async (id: number, from: string, to: string): Promise<PricePreviewResponse> => {
    const { data } = await api.get<PricePreviewResponse>(`${BASE_URL}/${id}/price`, {
      params: { from, to }
    });
    return data;
  },

  // 9. Room stats
  getStats: async (): Promise<RoomStats> => {
    const { data } = await api.get<RoomStatsResponse>(`${BASE_URL}/stats`);
    return data.data;
  },
};