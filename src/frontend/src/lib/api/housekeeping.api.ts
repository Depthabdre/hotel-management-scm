import { api } from './axios.instance';
import {
  HouseKeepingTaskListResponse,
  SingleHouseKeepingTaskResponse,
  CreateHouseKeepingTaskPayload,
  UpdateTaskStatusPayload,
  HousekeepingStatsResponse,
} from '@/types/housekeeping';

const BASE_URL = '/api/v1/housekeeping/tasks';
const STATS_URL = '/api/v1/housekeeping/stats';

export interface HouseKeepingTaskFilters {
  status?: string;
  taskType?: string;
  search?: string;
  roomId?: number;
  page?: number;
  limit?: number;
}

export const housekeepingApi = {
  getTasks: async (filters: HouseKeepingTaskFilters = {}): Promise<HouseKeepingTaskListResponse> => {
    const { data } = await api.get<HouseKeepingTaskListResponse>(BASE_URL, { params: filters });
    return data;
  },

  getTaskById: async (id: number): Promise<SingleHouseKeepingTaskResponse> => {
    const { data } = await api.get<SingleHouseKeepingTaskResponse>(`${BASE_URL}/${id}`);
    return data;
  },

  createTask: async (payload: CreateHouseKeepingTaskPayload): Promise<SingleHouseKeepingTaskResponse> => {
    const { data } = await api.post<SingleHouseKeepingTaskResponse>(BASE_URL, payload);
    return data;
  },

  updateTaskStatus: async (id: number, payload: UpdateTaskStatusPayload): Promise<SingleHouseKeepingTaskResponse> => {
    const { data } = await api.patch<SingleHouseKeepingTaskResponse>(`${BASE_URL}/${id}/status`, payload);
    return data;
  },

  getStats: async (): Promise<HousekeepingStatsResponse> => {
    const { data } = await api.get<HousekeepingStatsResponse>(STATS_URL);
    return data;
  },
};

