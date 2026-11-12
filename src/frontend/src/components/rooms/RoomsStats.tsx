// frontend/src/components/rooms/RoomsStats.tsx
'use client';

import React from 'react';
import { Room, RoomStatus, RoomStats } from '@/types/rooms';
import { BedDouble, Hammer, Users, Paintbrush, Lock } from 'lucide-react';
import { StatCard } from '@/components/ui/stat-card';
import { useTranslations } from 'next-intl';
import { formatRoomStatus } from '@/lib/i18n/formatters';

interface RoomsStatsProps {
  stats?: RoomStats | undefined;
  rooms?: Room[] | undefined;
  isLoading: boolean;
}

const STAT_CONFIG: { status: RoomStatus; icon: typeof BedDouble; trend: string; trendType: 'up' | 'down' }[] = [
  { status: 'AVAILABLE', icon: BedDouble, trend: '+2.4%', trendType: 'up' },
  { status: 'MAINTENANCE', icon: Hammer, trend: '+2.4%', trendType: 'up' },
  { status: 'OCCUPIED', icon: Users, trend: '-2.4%', trendType: 'down' },
  { status: 'CLEANING', icon: Paintbrush, trend: '+2.4%', trendType: 'up' },
  { status: 'OUT_OF_ORDER', icon: Lock, trend: '+2.4%', trendType: 'up' },
];

export function RoomsStats({ stats, rooms, isLoading }: RoomsStatsProps) {
  const tEnums = useTranslations('Enums');

  const percentages = React.useMemo(() => {
    const emptyResult: Record<RoomStatus, number> = {
      AVAILABLE: 0,
      MAINTENANCE: 0,
      OCCUPIED: 0,
      CLEANING: 0,
      OUT_OF_ORDER: 0,
    };

    if (isLoading) {
      return emptyResult;
    }

    const counts: Record<string, number> = {
      AVAILABLE: 0,
      MAINTENANCE: 0,
      OCCUPIED: 0,
      CLEANING: 0,
      OUT_OF_ORDER: 0,
    };

    if (stats) {
      counts.AVAILABLE = stats.available || 0;
      counts.MAINTENANCE = stats.maintenance || 0;
      counts.OCCUPIED = stats.occupied || 0;
      counts.CLEANING = stats.cleaning || 0;
      counts.OUT_OF_ORDER = stats.outOfOrder || 0;
    } else if (rooms && rooms.length > 0) {
      const activeRooms = rooms.filter((r) => r.active);
      activeRooms.forEach((r) => {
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
  }, [stats, rooms, isLoading]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 w-full">
      {STAT_CONFIG.map(({ status, icon, trend, trendType }) => (
        <StatCard
          key={status}
          percentage={percentages[status] || 0}
          label={formatRoomStatus(status, tEnums)}
          icon={icon}
          trend={trend}
          trendType={trendType}
          isLoading={isLoading}
        />
      ))}
    </div>
  );
}
