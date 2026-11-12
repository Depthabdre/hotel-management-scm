// frontend/src/components/reservations/ReservationsStats.tsx
'use client';

import React from 'react';
import { Reservation, ReservationStatus, ReservationStats as ReservationStatsData } from '@/types/reservations';
import { CircleCheck, CalendarClock, LogIn, LogOut, CircleX } from 'lucide-react';
import { StatCard } from '@/components/ui/stat-card';
import { useTranslations } from 'next-intl';
import { formatReservationStatus } from '@/lib/i18n/formatters';

interface ReservationsStatsProps {
  stats?: ReservationStatsData | undefined;
  reservations?: Reservation[] | undefined;
  isLoading: boolean;
}

const STAT_CONFIG: { status: ReservationStatus; icon: React.ComponentType<{ className?: string }>; trend: string; trendType: 'up' | 'down' }[] = [
  { status: 'CONFIRMED', icon: CircleCheck, trend: '+2.4%', trendType: 'up' },
  { status: 'PENDING', icon: CalendarClock, trend: '+2.4%', trendType: 'up' },
  { status: 'CHECKED_IN', icon: LogIn, trend: '-2.4%', trendType: 'down' },
  { status: 'CHECKED_OUT', icon: LogOut, trend: '+2.4%', trendType: 'up' },
  { status: 'CANCELLED', icon: CircleX, trend: '+2.4%', trendType: 'up' },
];

export function ReservationsStats({ stats, reservations, isLoading }: ReservationsStatsProps) {
  const tEnums = useTranslations('Enums');

  const percentages = React.useMemo(() => {
    const emptyResult: Record<ReservationStatus, number> = {
      CONFIRMED: 0,
      PENDING: 0,
      CHECKED_IN: 0,
      CHECKED_OUT: 0,
      CANCELLED: 0,
      NO_SHOW: 0,
    };

    if (isLoading) {
      return emptyResult;
    }

    const counts: Record<string, number> = {
      CONFIRMED: 0,
      PENDING: 0,
      CHECKED_IN: 0,
      CHECKED_OUT: 0,
      CANCELLED: 0,
    };

    if (stats) {
      counts.CONFIRMED = stats.confirmed || 0;
      counts.PENDING = stats.pending || 0;
      counts.CHECKED_IN = stats.checkedIn || 0;
      counts.CHECKED_OUT = stats.checkedOut || 0;
      counts.CANCELLED = stats.cancelled || 0;
    } else if (reservations && reservations.length > 0) {
      reservations.forEach((r) => {
        if (r.status && r.status in counts) {
          counts[r.status]++;
        }
      });
    } else {
      return emptyResult;
    }

    const totalDisplayed = Object.values(counts).reduce((sum, c) => sum + c, 0);
    if (totalDisplayed === 0) return emptyResult;

    // Largest Remainder Method (Hare-Niemeyer) to ensure sum is strictly 100%
    const items = STAT_CONFIG.map(({ status }) => {
      const raw = ((counts[status] || 0) / totalDisplayed) * 100;
      const floor = Math.floor(raw);
      const remainder = raw - floor;
      return { status, floor, remainder };
    });

    const sumFloor = items.reduce((sum, item) => sum + item.floor, 0);
    const remainderNeeded = 100 - sumFloor;

    const sortedByRemainder = [...items].sort((a, b) => b.remainder - a.remainder);
    const bonusStatuses = new Set(
      sortedByRemainder.slice(0, remainderNeeded).map((item) => item.status)
    );

    const result = { ...emptyResult };
    items.forEach((item) => {
      result[item.status] = item.floor + (bonusStatuses.has(item.status) ? 1 : 0);
    });

    return result;
  }, [stats, reservations, isLoading]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 w-full">
      {STAT_CONFIG.map(({ status, icon, trend, trendType }) => (
        <StatCard
          key={status}
          percentage={percentages[status] || 0}
          label={formatReservationStatus(status, tEnums)}
          icon={icon}
          trend={trend}
          trendType={trendType}
          isLoading={isLoading}
        />
      ))}
    </div>
  );
}

