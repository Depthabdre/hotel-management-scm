// frontend/src/components/housekeeping/HousekeepingStats.tsx
'use client';

import React from 'react';
import { HousekeepingStatsData } from '@/types/housekeeping';
import { CircleCheck, CalendarClock, Paintbrush, Wrench } from 'lucide-react';
import { StatCard } from '@/components/ui/stat-card';
import { useTranslations } from 'next-intl';

interface HousekeepingStatsProps {
  stats: HousekeepingStatsData | undefined;
  isLoading: boolean;
}

const STAT_CONFIG = [
  { key: 'done' as const, labelKey: 'stats.done' as const, icon: CircleCheck, trend: '+2.4%', trendType: 'up' as const },
  { key: 'pending' as const, labelKey: 'stats.pending' as const, icon: CalendarClock, trend: '+2.4%', trendType: 'up' as const },
  { key: 'cleaning' as const, labelKey: 'stats.cleaning' as const, icon: Paintbrush, trend: '-2.4%', trendType: 'down' as const },
  { key: 'maintenance' as const, labelKey: 'stats.maintenance' as const, icon: Wrench, trend: '+2.4%', trendType: 'up' as const },
] as const;

export function HousekeepingStats({ stats, isLoading }: HousekeepingStatsProps) {
  const t = useTranslations('Housekeeping');

  const percentages = React.useMemo(() => {
    const defaultResult = { done: 0, pending: 0, cleaning: 0, maintenance: 0 };
    if (!stats || isLoading) return defaultResult;

    // Helper for Hare-Niemeyer rounding on paired metrics
    const roundPair = (valA: number, valB: number) => {
      const pairTotal = valA + valB;
      if (pairTotal === 0) return [0, 0];

      const rawA = (valA / pairTotal) * 100;
      const rawB = (valB / pairTotal) * 100;

      const floorA = Math.floor(rawA);
      const floorB = Math.floor(rawB);

      const remA = rawA - floorA;
      const remB = rawB - floorB;

      const sumFloor = floorA + floorB;
      let pctA = floorA;
      let pctB = floorB;

      if (sumFloor < 100) {
        if (remA >= remB) {
          pctA += (100 - sumFloor);
        } else {
          pctB += (100 - sumFloor);
        }
      }

      return [pctA, pctB];
    };

    // Status dimension: Done + Pending = 100%
    const [donePct, pendingPct] = roundPair(stats.done || 0, stats.pending || 0);

    // Type dimension: Cleaning + Maintenance = 100%
    const [cleaningPct, maintenancePct] = roundPair(stats.cleaning || 0, stats.maintenance || 0);

    return {
      done: donePct,
      pending: pendingPct,
      cleaning: cleaningPct,
      maintenance: maintenancePct,
    };
  }, [stats, isLoading]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full font-poppins">
      {STAT_CONFIG.map(({ key, labelKey, icon, trend, trendType }) => (
        <StatCard
          key={key}
          percentage={percentages[key]}
          label={t(labelKey)}
          icon={icon}
          trend={trend}
          trendType={trendType}
          isLoading={isLoading}
        />
      ))}
    </div>
  );
}
