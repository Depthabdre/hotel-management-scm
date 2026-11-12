// frontend/src/components/dashboard/HotelHealthSection.tsx
'use client';

import React from 'react';
import { Card } from '@/components/ui/card';
import { RoomStats } from '@/types/rooms';
import { cn } from '@/lib/utils';
import { BedDouble, Paintbrush, Wrench, Users, Download } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface HotelHealthData {
  rooms: number;
  cleaning: number;
  maintenanceIssues: number;
  staff: number;
}

export interface HotelHealthSectionProps {
  stats?: RoomStats;
  healthData?: HotelHealthData;
  isLoading?: boolean;
  onExport?: () => void;
  className?: string;
}

export function HotelHealthSection({
  stats,
  healthData,
  isLoading = false,
  onExport,
  className,
}: HotelHealthSectionProps) {
  const t = useTranslations('Dashboard');
  const tNav = useTranslations('Navigation');

  const totalRooms = healthData?.rooms ?? stats?.total ?? 54;
  const activeCleaning = healthData?.cleaning ?? stats?.cleaning ?? 3;
  const maintenanceCount = healthData?.maintenanceIssues ?? ((stats?.maintenance ?? 0) + (stats?.outOfOrder ?? 3));
  const staffCount = healthData?.staff ?? 54;

  const hasIssues = maintenanceCount > 0;

  const healthItems = [
    {
      title: tNav('rooms'),
      subtitle: `${totalRooms} Units Total`,
      icon: BedDouble,
      iconColor: 'text-emerald-500',
      badgeText: 'GOOD',
      badgeType: 'good',
    },
    {
      title: tNav('housekeeping'),
      subtitle: `${activeCleaning} Active Cleaning`,
      icon: Paintbrush,
      iconColor: 'text-blue-500',
      badgeText: 'GOOD',
      badgeType: 'good',
    },
    {
      title: t('maintenanceIssue'),
      subtitle: `${maintenanceCount} Issues reported`,
      icon: Wrench,
      iconColor: 'text-rose-500',
      badgeText: hasIssues ? 'ATTENTION' : 'GOOD',
      badgeType: hasIssues ? 'attention' : 'good',
    },
    {
      title: tNav('staff'),
      subtitle: `${staffCount} on duty`,
      icon: Users,
      iconColor: 'text-amber-500',
      badgeText: 'GOOD',
      badgeType: 'good',
    },
  ];

  return (
    <Card
      className={cn(
        'bg-card rounded-[24px] border border-border/50 shadow-sm p-6 w-full flex flex-col justify-between font-poppins min-w-0',
        className
      )}
    >
      {/* 1. Header Row (Title + Subtitle on Left, Primary Download Icon on Right) */}
      <div className="flex items-start justify-between gap-3 mb-1 shrink-0">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
            {t('hotelHealth')}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5 font-normal">
            over all performance
          </p>
        </div>

        {onExport && (
          <button
            type="button"
            onClick={onExport}
            className="p-1.5 rounded-full text-primary hover:text-primary-hover hover:bg-primary/10 transition-colors cursor-pointer"
            aria-label="Download hotel health data"
          >
            <Download size={16} strokeWidth={2.2} />
          </button>
        )}
      </div>

      {/* 2. Badge Row (Comes on the row after the header) */}
      <div className="flex justify-end mb-2 shrink-0">
        <span
          className={cn(
            'text-[11px] font-semibold px-3 py-0.5 rounded-full border-0',
            hasIssues
              ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300'
              : 'bg-[#d9f99d] text-emerald-950 dark:bg-lime-900/60 dark:text-lime-200'
          )}
        >
          {hasIssues ? 'Overall: Attention' : 'Overall: Excellent'}
        </span>
      </div>

      {/* 3. Items List (Direct clean icons without background container or border) */}
      <div className="flex flex-col justify-between flex-1 min-h-0 w-full space-y-1 pt-1">
        {isLoading ? (
          <div className="flex flex-col justify-between h-full space-y-2">
            <div className="w-full h-11 bg-muted animate-pulse rounded-xl" />
            <div className="w-full h-11 bg-muted animate-pulse rounded-xl" />
            <div className="w-full h-11 bg-muted animate-pulse rounded-xl" />
            <div className="w-full h-11 bg-muted animate-pulse rounded-xl" />
          </div>
        ) : (
          healthItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={idx} className="flex items-center justify-between p-2 rounded-xl hover:bg-secondary/40 transition-colors">
                <div className="flex items-center gap-3">
                  <Icon className={cn('w-4 h-4 shrink-0', item.iconColor)} />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-foreground">
                      {item.title}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-normal">
                      {item.subtitle}
                    </span>
                  </div>
                </div>

                <span
                  className={cn(
                    'text-[10px] font-bold tracking-wide px-2.5 py-0.5 rounded-full uppercase border-0',
                    item.badgeType === 'good' && 'bg-emerald-100/80 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border dark:border-emerald-800/50',
                    item.badgeType === 'attention' && 'bg-rose-100/80 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 dark:border dark:border-rose-800/50'
                  )}
                >
                  {item.badgeText}
                </span>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
