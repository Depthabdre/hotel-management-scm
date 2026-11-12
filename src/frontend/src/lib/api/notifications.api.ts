// frontend/src/lib/api/notifications.api.ts
import { api } from './axios.instance';
import {
  NotificationListParams,
  NotificationListResponse,
  UnreadCountResponse,
  MarkReadResponse,
  MarkAllReadResponse,
} from '@/types/notifications';

const BASE_URL = '/api/v1/notifications';

export const notificationsApi = {
  // 1. List notifications (dropdown and full page)
  getNotifications: async (params: NotificationListParams = {}): Promise<NotificationListResponse> => {
    const { data } = await api.get<NotificationListResponse>(BASE_URL, { params });
    return data;
  },

  // 2. Unread notification count (for topbar badge)
  getUnreadCount: async (): Promise<UnreadCountResponse> => {
    const { data } = await api.get<UnreadCountResponse>(`${BASE_URL}/unread-count`);
    return data;
  },

  // 3. Mark a single notification as read
  markRead: async (id: number): Promise<MarkReadResponse> => {
    const { data } = await api.patch<MarkReadResponse>(`${BASE_URL}/${id}/read`);
    return data;
  },

  // 4. Mark all notifications as read
  markAllRead: async (): Promise<MarkAllReadResponse> => {
    const { data } = await api.patch<MarkAllReadResponse>(`${BASE_URL}/read-all`);
    return data;
  },
};
