// frontend/src/types/notifications.ts

export type NotificationType =
  | 'RESERVATION_CREATED'
  | 'RESERVATION_CANCELLED'
  | 'RESERVATION_NO_SHOW'
  | 'GUEST_CHECKED_IN'
  | 'GUEST_CHECKED_OUT'
  | 'HOUSEKEEPING_TASK_CREATED'
  | 'HOUSEKEEPING_TASK_DONE'
  | 'ROOM_MAINTENANCE'
  | 'INVOICE_ISSUED'
  | 'INVOICE_VOIDED'
  | 'PAYMENT_RECORDED'
  | 'USER_CREATED';

export interface NotificationItem {
  id: number;
  userId: number;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  entity: string | null;
  entityId: number | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListMeta {
  page: number;
  limit: number;
  total: number;
  unread: number;
}

export interface NotificationListResponse {
  status: string;
  message: string;
  data: NotificationItem[];
  meta: NotificationListMeta;
}

export interface UnreadCountResponse {
  status: string;
  message: string;
  data: {
    unread: number;
  };
}

export interface MarkReadResponse {
  status: string;
  message: string;
  data: {
    id: number;
    unread: number;
  };
}

export interface MarkAllReadResponse {
  status: string;
  message: string;
  data: {
    unread: number;
  };
}

export interface NotificationListParams {
  unreadOnly?: boolean;
  page?: number;
  limit?: number;
}

/**
 * Normalizes notification links across frontend routes to prevent 404s and optimize deep-linking.
 */
export function resolveNotificationLink(
  notificationOrLink: { link: string | null; title?: string; body?: string } | string | null
): string {
  const link =
    typeof notificationOrLink === 'string'
      ? notificationOrLink
      : notificationOrLink?.link ?? null;

  if (!link) return '/notifications';

  // Map /rooms/:id -> extract room number from title (e.g. "Room 101...") and search by room number
  if (link.startsWith('/rooms/')) {
    if (typeof notificationOrLink === 'object' && notificationOrLink?.title) {
      const roomNumberMatch = notificationOrLink.title.match(/Room\s+([A-Za-z0-9-]+)/i);
      if (roomNumberMatch) {
        return `/rooms?search=${roomNumberMatch[1]}`;
      }
    }
    return '/rooms';
  }

  // Map /billing?invoiceId=:id -> /billing/invoices/:id (direct invoice document view)
  const invoiceMatch = link.match(/\/billing\?invoiceId=(\d+)/);
  if (invoiceMatch) {
    return `/billing/invoices/${invoiceMatch[1]}`;
  }

  return link;
}
