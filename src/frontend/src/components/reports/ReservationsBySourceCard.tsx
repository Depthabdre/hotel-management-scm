// frontend/src/components/reports/ReservationsBySourceCard.tsx
'use client';

import React from 'react';
import { Download } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useTranslations } from 'next-intl';
import { ReservationsBySourceData } from '@/types/reports';

interface ReservationsBySourceCardProps {
  data?: ReservationsBySourceData;
  isLoading?: boolean;
  onExport?: () => void;
  className?: string;
}

const SOURCE_COLORS: Record<string, string> = {
  WALK_IN: 'bg-[#D9F99D]',
  ONLINE: 'bg-[#BBF7D0]',
  WEBSITE: 'bg-[#BBF7D0]',
  PHONE: 'bg-[#EAB308]',
};

const DEFAULT_SOURCES = [
  { source: 'WALK_IN', label: 'Walk-in', count: 0, percentage: 0 },
  { source: 'ONLINE', label: 'Online', count: 0, percentage: 0 },
  { source: 'PHONE', label: 'Phone call', count: 0, percentage: 0 },
];

export function ReservationsBySourceCard({
  data,
  isLoading,
  onExport,
  className = '',
}: ReservationsBySourceCardProps) {
  const t = useTranslations('Reports.reservationsBySource');

  const sources = data?.sources !== undefined ? data.sources : DEFAULT_SOURCES;

  return (
    <Card className={`bg-white dark:bg-card rounded-2xl border border-border/70 shadow-md p-5 flex flex-col justify-between font-poppins min-w-0 ${className}`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-2 shrink-0">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
            {t('title')}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5 font-normal">
            {t('subtitle')}
          </p>
        </div>
        {onExport && (
          <button
            type="button"
            onClick={onExport}
            className="p-1 rounded-full text-primary hover:text-primary-hover hover:bg-primary/10 transition-colors cursor-pointer"
            aria-label="Download reservations by source data"
          >
            <Download size={16} strokeWidth={2.2} />
          </button>
        )}
      </div>

      {/* Progress Bars (6px Radius) */}
      <div className="flex-1 flex flex-col justify-center gap-3.5 my-auto py-1">
        {isLoading ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-6 bg-muted rounded-[6px] w-full" />
            <div className="h-6 bg-muted rounded-[6px] w-full" />
            <div className="h-6 bg-muted rounded-[6px] w-full" />
          </div>
        ) : (
          sources.map((item) => {
            const colorClass = SOURCE_COLORS[item.source] || 'bg-primary';
            const label =
              item.source === 'WALK_IN'
                ? t('walkIn')
                : item.source === 'ONLINE' || item.source === 'WEBSITE'
                ? t('website')
                : item.source === 'PHONE'
                ? t('phoneCall')
                : item.label;

            return (
              <div key={item.source} className="flex items-center gap-3 w-full">
                <span className="w-20 sm:w-24 text-xs font-medium text-muted-foreground shrink-0 truncate">
                  {label}
                </span>

                {/* Progress Track (rounded-[6px]) */}
                <div className="flex-1 h-6 bg-secondary/40 rounded-[6px] overflow-hidden relative">
                  <div
                    className={`h-full rounded-[6px] transition-all duration-700 ease-out ${colorClass}`}
                    style={{ width: `${Math.max(item.percentage, 10)}%` }}
                  />
                </div>

                {/* Values & Percentage */}
                <div className="flex flex-col items-end shrink-0 min-w-[48px] text-right">
                  <span className="text-xs font-bold text-foreground leading-tight">{item.count}</span>
                  <span className="text-[10px] text-muted-foreground leading-tight">({item.percentage.toFixed(1)}%)</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
