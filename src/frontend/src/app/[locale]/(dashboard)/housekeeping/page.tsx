// frontend/src/app/[locale]/(dashboard)/housekeeping/page.tsx
'use client';

import React from 'react';
import { useHousekeepingStatsQuery } from '@/hooks/housekeeping/useHousekeeping';
import { HousekeepingStats } from '@/components/housekeeping/HousekeepingStats';
import { HousekeepingBoard } from '@/components/housekeeping/HousekeepingBoard';
import { usePageTour } from '@/components/guidance/useGuidanceStore';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

function HousekeepingPageContent() {
  const t = useTranslations('Housekeeping');

  // Automatically triggers first-encounter step-by-step guidance for Housekeeping
  usePageTour('HOUSEKEEPING');

  const { data: statsData, isLoading: statsLoading } = useHousekeepingStatsQuery();

  return (
    <div className="flex flex-col gap-6 lg:h-full pb-2 lg:overflow-hidden lg:px-2 font-poppins">
      <div data-tour="housekeeping-stats" className="shrink-0 animate-in fade-in slide-in-from-top-4 duration-300">
        <h2 className="lg:hidden text-[14px] text-center leading-5 font-medium text-foreground mb-4">
          {t('overview')}
        </h2>
        <HousekeepingStats stats={statsData?.data} isLoading={statsLoading} />
      </div>

      <section
        data-tour="housekeeping-board"
        className={cn(
          "flex-1 flex flex-col min-h-0 overflow-visible lg:overflow-y-auto relative transition-all duration-300",
          "bg-transparent lg:bg-card p-0 lg:p-6 rounded-none lg:rounded-[24px] border-0 lg:border lg:border-border/50 shadow-none lg:shadow-xs"
        )}
      >
        <HousekeepingBoard />
      </section>
    </div>
  );
}

export default function HousekeepingPage() {
  const t = useTranslations('Housekeeping');
  return (
    <React.Suspense fallback={<div className="p-8 text-muted-foreground animate-pulse font-semibold">{t('loadingHousekeeping')}</div>}>
      <HousekeepingPageContent />
    </React.Suspense>
  );
}
