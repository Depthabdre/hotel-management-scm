// frontend/src/components/notifications/NotificationsPageView.tsx
'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from '@/i18n/routing';
import { useTranslations, useLocale } from 'next-intl';
import {
  Calendar,
  Paintbrush,
  Wrench,
  FileText,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  CheckCheck,
  Loader2,
  BellRing,
} from 'lucide-react';
import {
  useInfiniteNotifications,
  useNotifications,
  useUnreadCount,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
} from '@/hooks/notifications/useNotifications';
import {
  NotificationItem,
  NotificationType,
  resolveNotificationLink,
} from '@/types/notifications';
import { formatRelativeTime } from '@/lib/i18n/formatters';

function getNotificationVisuals(type: NotificationType, tNotifications: (key: string) => string): {
  icon: React.ReactNode;
  bg: string;
  badge: string;
} {
  switch (type) {
    case 'RESERVATION_CREATED':
      return {
        icon: <Calendar size={18} className="text-emerald-700 dark:text-emerald-300" />,
        bg: 'bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/60',
        badge: tNotifications('badgeReservation'),
      };
    case 'RESERVATION_CANCELLED':
    case 'RESERVATION_NO_SHOW':
      return {
        icon: <AlertCircle size={18} className="text-rose-700 dark:text-rose-300" />,
        bg: 'bg-rose-100 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800/60',
        badge: tNotifications('badgeBookingAlert'),
      };
    case 'GUEST_CHECKED_IN':
      return {
        icon: <CheckCircle2 size={18} className="text-blue-700 dark:text-blue-300" />,
        bg: 'bg-blue-100 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800/60',
        badge: tNotifications('badgeCheckIn'),
      };
    case 'GUEST_CHECKED_OUT':
      return {
        icon: <Paintbrush size={18} className="text-amber-700 dark:text-amber-300" />,
        bg: 'bg-amber-100 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800/60',
        badge: tNotifications('badgeCheckOut'),
      };
    case 'HOUSEKEEPING_TASK_CREATED':
    case 'HOUSEKEEPING_TASK_DONE':
      return {
        icon: <Paintbrush size={18} className="text-amber-700 dark:text-amber-300" />,
        bg: 'bg-amber-100 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800/60',
        badge: tNotifications('badgeHousekeeping'),
      };
    case 'ROOM_MAINTENANCE':
      return {
        icon: <Wrench size={18} className="text-orange-700 dark:text-orange-300" />,
        bg: 'bg-orange-100 dark:bg-orange-950/70 border border-orange-200 dark:border-orange-800/60',
        badge: tNotifications('badgeMaintenance'),
      };
    case 'INVOICE_ISSUED':
    case 'INVOICE_VOIDED':
    case 'PAYMENT_RECORDED':
      return {
        icon: <FileText size={18} className="text-violet-700 dark:text-violet-300" />,
        bg: 'bg-violet-100 dark:bg-violet-950/70 border border-violet-200 dark:border-violet-800/60',
        badge: tNotifications('badgeBilling'),
      };
    case 'USER_CREATED':
      return {
        icon: <UserPlus size={18} className="text-indigo-700 dark:text-indigo-300" />,
        bg: 'bg-indigo-100 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800/60',
        badge: tNotifications('badgeStaff'),
      };
    default:
      return {
        icon: <Calendar size={18} className="text-neutral-700 dark:text-neutral-300" />,
        bg: 'bg-neutral-100 dark:bg-[#354141] border border-neutral-200 dark:border-[#485757]',
        badge: tNotifications('badgeGeneral'),
      };
  }
}

export default function NotificationsPageView() {
  const router = useRouter();
  const locale = useLocale();
  const tNotifications = useTranslations('Notifications');
  const tCommon = useTranslations('Common');

  const [unreadOnly, setUnreadOnly] = useState(false);
  const observerRef = useRef<HTMLDivElement | null>(null);

  // Active infinite scroll list
  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteNotifications({
    unreadOnly,
    limit: 10,
  });

  // Global counts tracking (independent of active filter tab)
  const { data: allSummaryData } = useNotifications({ limit: 1 });
  const { data: unreadData } = useUnreadCount();

  const { mutate: markAsRead } = useMarkNotificationRead();
  const { mutate: markAllAsRead, isPending: isMarkingAll } = useMarkAllNotificationsRead();

  const notifications = useMemo(() => {
    const raw = data?.pages.flatMap((page) => page.data) ?? [];
    const seen = new Set<number>();
    return raw.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [data]);

  // True unread count and true all count
  const unreadTotal = unreadData?.data?.unread ?? data?.pages[0]?.meta?.unread ?? 0;
  const totalCount =
    allSummaryData?.meta?.total ?? (!unreadOnly ? data?.pages[0]?.meta?.total ?? 0 : 0);

  // Infinite scroll trigger
  useEffect(() => {
    const target = observerRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1, rootMargin: '100px' }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleNotificationClick = (notification: NotificationItem) => {
    if (notification.readAt === null) {
      markAsRead(notification.id);
    }
    const destination = resolveNotificationLink(notification);
    router.push(destination);
  };

  return (
    <div className="w-full max-w-4xl mx-auto h-full flex flex-col min-h-0 pb-2 overflow-hidden">
      {/* Single Continuous Unified Container taking all remaining height */}
      <div className="bg-card rounded-[var(--radius-medium)] border border-border shadow-xs overflow-hidden flex flex-col flex-1 min-h-0">
        {/* Top Filter Controls Section (Sticky / Pinned at Top) */}
        <div className="shrink-0 sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5 border-b border-border bg-card">
          {/* Left Side: Segmented Filter Buttons */}
          <div className="flex items-center bg-secondary dark:bg-[#1a2024] p-1 rounded-full border border-border text-xs font-medium">
            <button
              type="button"
              onClick={() => setUnreadOnly(false)}
              className={`px-3 py-1 sm:px-4 sm:py-1.5 rounded-full transition-all cursor-pointer ${
                !unreadOnly
                  ? 'bg-card dark:bg-[#2d373c] text-foreground font-semibold shadow-xs border border-border/50'
                  : 'text-muted-foreground hover:text-foreground font-medium'
              }`}
            >
              {tNotifications('allWithCount', { count: totalCount })}
            </button>
            <button
              type="button"
              onClick={() => setUnreadOnly(true)}
              className={`px-3 py-1 sm:px-4 sm:py-1.5 rounded-full transition-all cursor-pointer ${
                unreadOnly
                  ? 'bg-card dark:bg-[#2d373c] text-foreground font-semibold shadow-xs border border-border/50'
                  : 'text-muted-foreground hover:text-foreground font-medium'
              }`}
            >
              {tNotifications('unreadWithCount', { count: unreadTotal })}
            </button>
          </div>

          {/* Right Side: Mark All As Read Button */}
          {unreadTotal > 0 && (
            <button
              type="button"
              onClick={() => markAllAsRead()}
              disabled={isMarkingAll}
              className="flex items-center gap-1.5 px-3.5 py-1.5 sm:py-2 rounded-full bg-secondary hover:bg-secondary-hover active:scale-95 text-xs font-semibold text-foreground transition-all border border-border cursor-pointer disabled:opacity-50 shadow-2xs"
            >
              <CheckCheck size={14} />
              <span>{tNotifications('markAllAsRead')}</span>
            </button>
          )}
        </div>

        {/* Notifications Rows Section (Independently Scrollable Body) */}
        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-border/40">
          {isLoading ? (
            <div className="divide-y divide-border/40">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="p-3.5 sm:p-4 flex items-start gap-3.5 animate-pulse"
                >
                  <div className="size-10 rounded-full bg-secondary dark:bg-[#354141] shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 bg-secondary dark:bg-[#354141] rounded w-1/3" />
                    <div className="h-3 bg-secondary dark:bg-[#354141] rounded w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-10 text-center flex flex-col items-center justify-center">
              <div className="size-12 rounded-full bg-secondary dark:bg-[#354141] border border-border dark:border-[#485757] flex items-center justify-center text-muted-foreground mb-3">
                <BellRing size={20} />
              </div>
              <h2 className="text-sm font-semibold text-foreground">
                {unreadOnly ? tNotifications('noUnread') : tNotifications('noNotifications')}
              </h2>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                {unreadOnly
                  ? tNotifications('noUnreadDesc')
                  : tNotifications('noNotificationsDesc')}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/40">
              {notifications.map((notification) => {
                const visual = getNotificationVisuals(notification.type, tNotifications);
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
                    className={`group flex items-start sm:items-center justify-between gap-3.5 p-3.5 sm:p-4 transition-colors text-left cursor-pointer ${
                      isUnread
                        ? 'bg-primary/5 hover:bg-primary/10 dark:bg-primary/10 dark:hover:bg-primary/15'
                        : 'bg-card hover:bg-secondary/40'
                    }`}
                  >
                    {/* Left: Avatar + Details */}
                    <div className="flex items-start gap-3 sm:gap-3.5 min-w-0 flex-1">
                      {/* Category Circle Icon */}
                      <div
                        className={`size-10 rounded-full ${visual.bg} flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs`}
                      >
                        {visual.icon}
                      </div>

                      {/* Body Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <span
                            className={`text-xs sm:text-sm truncate tracking-tight ${
                              isUnread ? 'font-bold text-foreground' : 'font-semibold text-foreground'
                            }`}
                          >
                            {notification.title}
                          </span>
                          <span className="rounded-full bg-secondary dark:bg-[#354141] text-muted-foreground dark:text-neutral-300 border border-border dark:border-[#485757] px-2 py-0.5 text-[10px] font-medium">
                            {visual.badge}
                          </span>
                          <span className="text-[10px] sm:text-xs text-muted-foreground/70 font-normal">
                            • {formatRelativeTime(notification.createdAt, locale)}
                          </span>
                        </div>

                        <p
                          className={`text-[11px] sm:text-xs mt-1 leading-relaxed ${
                            isUnread ? 'text-foreground/75 font-normal' : 'text-muted-foreground/80 font-normal'
                          }`}
                        >
                          {notification.body}
                        </p>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 self-center">
                      {isUnread && (
                        <span
                          className="size-2 rounded-full bg-primary shrink-0 shadow-2xs"
                          title="Unread"
                        />
                      )}
                      <span className="text-[11px] sm:text-xs font-semibold text-foreground/85 group-hover:text-primary transition-colors">
                        {tCommon('view')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Intersection Sentinel for Infinite Scroll */}
          <div ref={observerRef} className="h-2" />

          {/* Bottom Loading / Infinite Pagination Feedback */}
          {isFetchingNextPage && (
            <div className="flex items-center justify-center gap-2 py-3.5 border-t border-border text-xs text-muted-foreground">
              <Loader2 size={15} className="animate-spin text-primary" />
              <span>{tNotifications('loadingMore')}</span>
            </div>
          )}

          {!hasNextPage && notifications.length > 0 && (
            <div className="text-center py-3.5 border-t border-border text-[11px] text-muted-foreground">
              {tNotifications('reachedEnd')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

