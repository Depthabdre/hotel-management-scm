// frontend/src/hooks/notifications/useNotifications.ts
import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
  InfiniteData,
  QueryKey,
} from '@tanstack/react-query';
import { notificationsApi } from '@/lib/api/notifications.api';
import { useAuthStore } from '@/store/auth.store';
import {
  NotificationListParams,
  NotificationListResponse,
  UnreadCountResponse,
} from '@/types/notifications';

export const notificationKeys = {
  all: (userId?: number | null) => ['notifications', userId ?? 'anonymous'] as const,
  lists: (userId?: number | null) => [...notificationKeys.all(userId), 'list'] as const,
  list: (userId: number | null | undefined, params: NotificationListParams) =>
    [...notificationKeys.lists(userId), params] as const,
  infiniteLists: (userId?: number | null) => [...notificationKeys.all(userId), 'infinite-list'] as const,
  infiniteList: (userId: number | null | undefined, params: Omit<NotificationListParams, 'page'>) =>
    [...notificationKeys.infiniteLists(userId), params] as const,
  unreadCount: (userId?: number | null) => [...notificationKeys.all(userId), 'unread-count'] as const,
};

/**
 * Hook for fetching a single page list of notifications (e.g. topbar dropdown with limit=3)
 * User-scoped to prevent cross-account cache leaks.
 */
export function useNotifications(params: NotificationListParams = {}) {
  const userId = useAuthStore((s) => s.user?.id);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: notificationKeys.list(userId, params),
    queryFn: () => notificationsApi.getNotifications(params),
    enabled: isAuthenticated && !!userId,
    placeholderData: keepPreviousData,
  });
}

/**
 * Hook for infinite scrolling on the dedicated /notifications page
 * User-scoped to prevent cross-account cache leaks.
 */
export function useInfiniteNotifications(params: Omit<NotificationListParams, 'page'> = {}) {
  const userId = useAuthStore((s) => s.user?.id);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useInfiniteQuery<NotificationListResponse, Error, InfiniteData<NotificationListResponse>, QueryKey, number>({
    queryKey: notificationKeys.infiniteList(userId, params),
    initialPageParam: 1,
    enabled: isAuthenticated && !!userId,
    queryFn: ({ pageParam = 1 }) =>
      notificationsApi.getNotifications({
        ...params,
        page: pageParam,
      }),
    getNextPageParam: (lastPage) => {
      const { page, limit, total } = lastPage.meta;
      const hasMore = page * limit < total;
      return hasMore ? page + 1 : undefined;
    },
  });
}

/**
 * Hook for fetching the current unread notifications count
 * User-scoped with sensible 30s stale time to allow automatic background reconciliation.
 */
export function useUnreadCount() {
  const userId = useAuthStore((s) => s.user?.id);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: notificationKeys.unreadCount(userId),
    queryFn: () => notificationsApi.getUnreadCount(),
    enabled: isAuthenticated && !!userId,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}

/**
 * Hook for marking a single notification as read
 */
export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);

  return useMutation({
    mutationFn: (id: number) => notificationsApi.markRead(id),
    onSuccess: (response, id) => {
      // 1. Update unread count cache immediately for this user
      queryClient.setQueryData<UnreadCountResponse>(notificationKeys.unreadCount(userId), (old) => {
        if (!old) return old;
        return {
          ...old,
          data: { unread: response.data.unread },
        };
      });

      // 2. Optimistically mark item as read in single-page list queries
      queryClient.setQueriesData<NotificationListResponse>(
        { queryKey: notificationKeys.lists(userId) },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((item) =>
              item.id === id ? { ...item, readAt: item.readAt || new Date().toISOString() } : item
            ),
            meta: {
              ...old.meta,
              unread: response.data.unread,
            },
          };
        }
      );

      // 3. Optimistically mark item as read in infinite queries
      queryClient.setQueriesData<InfiniteData<NotificationListResponse>>(
        { queryKey: notificationKeys.infiniteLists(userId) },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              data: page.data.map((item) =>
                item.id === id ? { ...item, readAt: item.readAt || new Date().toISOString() } : item
              ),
              meta: {
                ...page.meta,
                unread: response.data.unread,
              },
            })),
          };
        }
      );
    },
  });
}

/**
 * Hook for marking all notifications as read
 */
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);

  return useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      // 1. Set unread count to 0 for this user
      queryClient.setQueryData<UnreadCountResponse>(notificationKeys.unreadCount(userId), (old) => {
        if (!old) return { status: 'success', message: 'Unread count retrieved', data: { unread: 0 } };
        return {
          ...old,
          data: { unread: 0 },
        };
      });

      // 2. Invalidate lists to sync full read timestamps
      queryClient.invalidateQueries({ queryKey: notificationKeys.lists(userId) });
      queryClient.invalidateQueries({ queryKey: notificationKeys.infiniteLists(userId) });
    },
  });
}
