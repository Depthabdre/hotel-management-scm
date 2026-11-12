// frontend/src/components/reports/HousekeepingCompletionCard.tsx
'use client';

import React from 'react';
import { Download } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useTranslations } from 'next-intl';
import { HousekeepingPerformance } from '@/types/reports';

interface HousekeepingCompletionCardProps {
  data?: HousekeepingPerformance;
  isLoading?: boolean;
  onExport?: () => void;
  className?: string;
}

export function HousekeepingCompletionCard({
  data,
  isLoading,
  onExport,
  className = '',
}: HousekeepingCompletionCardProps) {
  const t = useTranslations('Reports.housekeepingCard');

  const completed = data?.completed ?? 0;
  const total = data?.total ?? 0;
  const rate = data ? Math.round(data.completionRate <= 1 ? data.completionRate * 100 : data.completionRate) : 0;

  // Dynamic Target Status Logic
  const isTargetMet = data?.targetMet ?? (rate >= 80 && total > 0);
  const targetStatusLabel =
    total === 0
      ? t('inProgress')
      : isTargetMet
      ? t('targetMet')
      : rate >= 50
      ? t('inProgress')
      : t('belowTarget');

  // Prominent Circle Dimensions: r = 50 on a 120x120 viewBox
  const radius = 50;
  const circumference = 2 * Math.PI * radius; // 314.159
  const strokeDashoffset = circumference - (circumference * rate) / 100;

  return (
    <Card className={`bg-white dark:bg-card rounded-2xl border border-border/70 shadow-md p-5 flex flex-col justify-between font-poppins min-w-0 ${className}`}>
      {/* 1. Header */}
      <div className="flex items-start justify-between gap-3 mb-1 shrink-0">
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
            aria-label="Download housekeeping completion data"
          >
            <Download size={16} strokeWidth={2.2} />
          </button>
        )}
      </div>

      {/* 2. Prominently Sized Radial Progress Ring (Ring color: #D9F99D) */}
      <div className="flex flex-col items-center justify-center my-auto py-1 shrink-0">
        <div className="relative size-32 sm:size-36 flex items-center justify-center">
          <svg className="size-full transform -rotate-90" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r={radius}
              className="stroke-secondary/60 dark:stroke-secondary"
              strokeWidth="9"
              fill="none"
            />
            <circle
              cx="60"
              cy="60"
              r={radius}
              className="stroke-[#D9F99D] dark:stroke-[#D9F99D] transition-all duration-700 ease-in-out"
              strokeWidth="9"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-2xl sm:text-3xl font-extrabold text-foreground leading-none">
              {isLoading ? '...' : `${rate}%`}
            </span>
            <span className="text-[10px] text-muted-foreground font-medium mt-1">
              {targetStatusLabel}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Breakdown Details - All 3 Rows Explicit & Visible */}
      <div className="w-full flex flex-col gap-2 pt-1 text-xs shrink-0">
        {/* Row 1: Completed Task */}
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground font-medium text-xs">{t('completedTask')}</span>
          <span className="font-semibold text-foreground text-xs">{isLoading ? '...' : completed}</span>
        </div>

        {/* Row 2: Total Task */}
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground font-medium text-xs">{t('totalTask')}</span>
          <span className="font-semibold text-foreground text-xs">{isLoading ? '...' : total}</span>
        </div>

        {/* Row 3: Completion Rate (Semi-Bold Label & Value) */}
        <div className="flex items-center justify-between">
          <span className="text-foreground font-semibold text-xs">{t('completionRate')}</span>
          <span className="font-semibold text-foreground text-xs">{isLoading ? '...' : `${rate}%`}</span>
        </div>
      </div>
    </Card>
  );
}
