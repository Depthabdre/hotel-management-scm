// frontend/src/components/notifications/NotificationDropdown.tsx
'use client';

import { useState } from 'react';
import { useRouter } from '@/i18n/routing';
import {
  Bell,
  X,
  Calendar,
  Paintbrush,
  Wrench,
  FileText,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  useNotifications,
  useUnreadCount,
  useMarkNotificationRead,
} from '@/hooks/notifications/useNotifications';
import {
  NotificationItem,
  NotificationType,
  resolveNotificationLink,
} from '@/types/notifications';
import { useTranslations, useLocale } from 'next-intl';
import { formatRelativeTime } from '@/lib/i18n/formatters';

function getNotificationVisuals(type: NotificationType) {
  switch (type) {
    case 'RESERVATION_CREATED':
      return {
        icon: <Calendar size={16} className="text-emerald-700 dark:text-emerald-300" />,
        bg: 'bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/60',
      };
    case 'RESERVATION_CANCELLED':
    case 'RESERVATION_NO_SHOW':
      return {
        icon: <AlertCircle size={16} className="text-rose-700 dark:text-rose-300" />,
        bg: 'bg-rose-100 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800/60',
      };
    case 'GUEST_CHECKED_IN':
      return {
        icon: <CheckCircle2 size={16} className="text-blue-700 dark:text-blue-300" />,
        bg: 'bg-blue-100 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800/60',
      };
    case 'GUEST_CHECKED_OUT':
      return {
        icon: <Paintbrush size={16} className="text-amber-700 dark:text-amber-300" />,
        bg: 'bg-amber-100 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800/60',
      };
    case 'HOUSEKEEPING_TASK_CREATED':
    case 'HOUSEKEEPING_TASK_DONE':
      return {
        icon: <Paintbrush size={16} className="text-amber-700 dark:text-amber-300" />,
        bg: 'bg-amber-100 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800/60',
      };
    case 'ROOM_MAINTENANCE':
      return {
        icon: <Wrench size={16} className="text-orange-700 dark:text-orange-300" />,
        bg: 'bg-orange-100 dark:bg-orange-950/70 border border-orange-200 dark:border-orange-800/60',
      };
    case 'INVOICE_ISSUED':
    case 'INVOICE_VOIDED':
    case 'PAYMENT_RECORDED':
      return {
        icon: <FileText size={16} className="text-violet-700 dark:text-violet-300" />,
        bg: 'bg-violet-100 dark:bg-violet-950/70 border border-violet-200 dark:border-violet-800/60',
      };
    case 'USER_CREATED':
      return {
        icon: <UserPlus size={16} className="text-indigo-700 dark:text-indigo-300" />,
        bg: 'bg-indigo-100 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800/60',
      };
    default:
      return {
        icon: <Calendar size={16} className="text-neutral-700 dark:text-neutral-300" />,
        bg: 'bg-neutral-100 dark:bg-[#354141] border border-neutral-200 dark:border-[#485757]',
      };
  }
}

export default function NotificationDropdown() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const t = useTranslations('Notifications');
  const locale = useLocale();

  // Fast fetch of top 3 items for the dropdown
  const { data, isLoading } = useNotifications({ limit: 3 });
  const { data: unreadData } = useUnreadCount();
  const { mutate: markAsRead } = useMarkNotificationRead();

  const unreadCount = unreadData?.data?.unread ?? data?.meta?.unread ?? 0;
  const notifications = data?.data ?? [];

  const handleNotificationClick = (notification: NotificationItem) => {
    if (notification.readAt === null) {
      markAsRead(notification.id);
    }
    setOpen(false);
    const destination = resolveNotificationLink(notification);
    router.push(destination);
  };

  const handleViewAll = () => {
    setOpen(false);
    router.push('/notifications');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t('title')}
          className="size-9 aspect-square shrink-0 flex items-center justify-center rounded-full bg-secondary hover:bg-accent border border-border text-foreground transition-all active:scale-95 cursor-pointer relative shadow-2xs"
        >
          <Bell size={16} strokeWidth={2.2} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-xs animate-in zoom-in-75">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={10}
        className="w-[340px] sm:w-[380px] rounded-[var(--radius-medium)] border border-border bg-popover text-popover-foreground p-4 sm:p-5 shadow-xl z-50 flex flex-col gap-3"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-border">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-foreground tracking-tight">
              {t('title')}
            </h2>
            {unreadCount > 0 && (
              <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                {t('newCount', { count: unreadCount })}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close notifications"
            className="size-7 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        {/* Flat Continuous Notifications List */}
        <div className="flex flex-col divide-y divide-border/40">
          {isLoading ? (
            <div className="flex flex-col divide-y divide-border/40 py-1">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="py-2.5 flex items-start gap-3 animate-pulse"
                >
                  <div className="size-9 rounded-full bg-secondary shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 bg-secondary rounded w-3/4" />
                    <div className="h-2.5 bg-secondary rounded w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <div className="size-9 rounded-full bg-secondary flex items-center justify-center text-muted-foreground mb-2">
                <Clock size={16} />
              </div>
              <p className="text-xs font-medium text-foreground">{t('noNotifications')}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {t('noNotificationsDesc')}
              </p>
            </div>
          ) : (
            notifications.slice(0, 3).map((notification) => {
              const visual = getNotificationVisuals(notification.type);
              const isUnread = notification.readAt === null;

              return (
                <div
                  key={notification.id}
                  onClick={() => handleNotificationClick(notification)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleNotificationClick(notification);
                    }
                  }}
                  className={`group relative flex items-start gap-2.5 py-2.5 transition-colors text-left cursor-pointer ${
                    isUnread ? 'bg-primary/5 hover:bg-primary/10 dark:bg-primary/10 dark:hover:bg-primary/15' : 'bg-popover hover:bg-secondary/40'
                  }`}
                >
                  {/* Category Circle Icon Avatar */}
                  <div
                    className={`size-9 rounded-full ${visual.bg} flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs`}
                  >
                    {visual.icon}
                  </div>

                  {/* Body Details */}
                  <div className="flex-1 min-w-0 pr-1">
                    <div className="flex items-baseline justify-between gap-1.5">
                      <span
                        className={`text-xs truncate tracking-tight ${
                          isUnread ? 'font-bold text-foreground' : 'font-semibold text-foreground'
                        }`}
                      >
                        {notification.title}
                      </span>
                      <span className="text-[10px] text-muted-foreground/70 whitespace-nowrap shrink-0">
                        {formatRelativeTime(notification.createdAt, locale)}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] line-clamp-2 mt-0.5 leading-relaxed ${
                        isUnread ? 'text-foreground/75 font-normal' : 'text-muted-foreground/80 font-normal'
                      }`}
                    >
                      {notification.body}
                    </p>
                  </div>

                  {/* Right Actions: Unread dot + View Link */}
                  <div className="flex items-center gap-1.5 shrink-0 self-center pl-1">
                    {isUnread && (
                      <span
                        className="size-1.5 rounded-full bg-primary shrink-0 shadow-2xs"
                        title="Unread"
                      />
                    )}
                    <span className="text-[11px] font-semibold text-foreground/85 group-hover:text-primary transition-colors">
                      {t('view')}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer: View All Notifications Button */}
        <button
          type="button"
          onClick={handleViewAll}
          className="w-full bg-primary hover:bg-primary-hover active:scale-[0.98] text-primary-foreground font-semibold py-2.5 rounded-full text-xs text-center transition-all shadow-2xs cursor-pointer border border-transparent mt-1"
        >
          {t('viewAllNotifications')}
        </button>
      </PopoverContent>
    </Popover>
  );
}
