// frontend/src/lib/api/systemLogs.api.ts
import { api } from './axios.instance';
import {
  SystemLogsSummaryResponse,
  SystemLogsListResponse,
  SystemLogsListQueryParams,
} from '@/types/systemLogs';

const BASE_URL = '/api/v1/system-logs';

export const systemLogsApi = {
  getSummary: async (params?: { from?: string; to?: string }): Promise<SystemLogsSummaryResponse> => {
    const { data } = await api.get<SystemLogsSummaryResponse>(`${BASE_URL}/summary`, { params });
    return data;
  },

  getLogs: async (params?: SystemLogsListQueryParams): Promise<SystemLogsListResponse> => {
    const { data } = await api.get<SystemLogsListResponse>(BASE_URL, { params });
    return data;
  },
};
