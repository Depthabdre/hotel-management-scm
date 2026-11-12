import { api } from './axios.instance';
import { DashboardApiResponse } from '@/types/dashboard';

const BASE_URL = '/api/v1/dashboard';

export const dashboardApi = {
  getDashboard: async (): Promise<DashboardApiResponse> => {
    const response = await api.get<DashboardApiResponse>(BASE_URL);
    return response.data;
  },
};
