// frontend/src/providers/SocketProvider.tsx
'use client';

import { useEffect, useRef } from 'react';
import { useQueryClient, InfiniteData } from '@tanstack/react-query';
import { useAuthStore } from '@/store/auth.store';
import { initSocket, destroySocket } from '@/lib/socket.client';
import { useHousekeepingStore } from '@/store/housekeeping.store';
import { reservationKeys } from '@/hooks/reservations/useReservations';
import { roomKeys } from '@/hooks/rooms/useRooms';
import { notificationKeys } from '@/hooks/notifications/useNotifications';
import {
  NotificationItem,
  NotificationListResponse,
  UnreadCountResponse,
} from '@/types/notifications';

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const userId = user?.id;

  const previousUserIdRef = useRef<number | undefined>(userId);

  useEffect(() => {
    // Clear notification caches if user changes or logs out to prevent cross-account leaks
    if (!isAuthenticated || previousUserIdRef.current !== userId) {
      queryClient.removeQueries({ queryKey: ['notifications'] });
      previousUserIdRef.current = userId;
    }

    if (isAuthenticated && accessToken && userId) {
      const socket = initSocket();
      if (socket) {
        // Re-sync authoritative notification state when socket connects or reconnects
        const onConnect = () => {
          queryClient.invalidateQueries({ queryKey: notificationKeys.all(userId) });
        };

        const onRoomStatus = () => {
          queryClient.invalidateQueries({ queryKey: reservationKeys.lists() });
          queryClient.invalidateQueries({ queryKey: roomKeys.lists() });
        };

        const onNewNotification = (notification: NotificationItem) => {
          // 1. Increment unread count for current user
          queryClient.setQueryData<UnreadCountResponse>(
            notificationKeys.unreadCount(userId),
            (old) => {
              const current = old?.data?.unread ?? 0;
              return {
                status: 'success',
                message: 'Unread count retrieved',
                data: { unread: current + 1 },
              };
            }
          );

          // 2. Prepend to single-page list queries (e.g. topbar dropdown with limit: 3)
          // Slice to limit so dropdown never overflows its intended size
          queryClient.setQueriesData<NotificationListResponse>(
            { queryKey: notificationKeys.lists(userId) },
            (old) => {
              if (!old) return old;
              if (old.data.some((item) => item.id === notification.id)) return old;

              const limit = old.meta.limit || 3;
              const nextData = [notification, ...old.data].slice(0, limit);

              return {
                ...old,
                data: nextData,
                meta: {
                  ...old.meta,
                  total: old.meta.total + 1,
                  unread: old.meta.unread + 1,
                },
              };
            }
          );

          // 3. Prepend to infinite queries
          queryClient.setQueriesData<InfiniteData<NotificationListResponse>>(
            { queryKey: notificationKeys.infiniteLists(userId) },
            (old) => {
              if (!old || !old.pages.length) return old;
              const firstPage = old.pages[0];
              if (firstPage.data.some((item) => item.id === notification.id)) return old;

              return {
                ...old,
                pages: [
                  {
                    ...firstPage,
                    data: [notification, ...firstPage.data],
                    meta: {
                      ...firstPage.meta,
                      total: firstPage.meta.total + 1,
                      unread: firstPage.meta.unread + 1,
                    },
                  },
                  ...old.pages.slice(1),
                ],
              };
            }
          );
        };

        const onUnreadCount = (data: { count: number }) => {
          // 1. Sync badge counter
          queryClient.setQueryData<UnreadCountResponse>(
            notificationKeys.unreadCount(userId),
            () => ({
              status: 'success',
              message: 'Unread count retrieved',
              data: { unread: data.count },
            })
          );

          // 2. Reconcile read state in open lists across multiple tabs/sessions
          queryClient.invalidateQueries({ queryKey: notificationKeys.lists(userId) });
          queryClient.invalidateQueries({ queryKey: notificationKeys.infiniteLists(userId) });
        };

        socket.on('connect', onConnect);
        socket.on('room:status:updated', onRoomStatus);
        socket.on('notification:new', onNewNotification);
        socket.on('notification:unread', onUnreadCount);

        return () => {
          socket.off('connect', onConnect);
          socket.off('room:status:updated', onRoomStatus);
          socket.off('notification:new', onNewNotification);
          socket.off('notification:unread', onUnreadCount);
        };
      }
    } else {
      destroySocket();
      useHousekeepingStore.getState().reset();
    }

    return () => {
      destroySocket();
    };
  }, [isAuthenticated, accessToken, userId, queryClient]);

  return <>{children}</>;
}
