// frontend/src/components/reports/StaffStatusGaugeCard.tsx
'use client';

import React from 'react';
import { Download } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useTranslations } from 'next-intl';
import { StaffStatusData } from '@/types/reports';

interface StaffStatusGaugeCardProps {
  data?: StaffStatusData;
  isLoading?: boolean;
  onExport?: () => void;
  className?: string;
}

export function StaffStatusGaugeCard({
  data,
  isLoading,
  onExport,
  className = '',
}: StaffStatusGaugeCardProps) {
  const t = useTranslations('Reports.staffStatus');

  const totalStaff = data?.totalStaff ?? 0;
  const activeCount = data?.active ?? 0;
  const deactivatedCount = data?.deactivated ?? 0;
  const activePct = data?.activePercentage ?? (totalStaff > 0 ? (activeCount / totalStaff) * 100 : 0);
  const deactivatedPct = data?.deactivatedPercentage ?? (totalStaff > 0 ? (deactivatedCount / totalStaff) * 100 : 0);

  // Exact Colors: Active (#BBF7D0), Deactivated (#FECACA)
  const COLOR_ACTIVE = '#BBF7D0';
  const COLOR_DEACTIVATED = '#FECACA';

  // Precision 180° SVG Arc Geometry
  // Arc spans from (26, 80) up to (90, 16) and down to (154, 80)
  const R = 64;
  const semiCircumference = Math.PI * R; // 201.06

  const activeRatio = totalStaff > 0 ? activeCount / totalStaff : 1;
  const deactivatedRatio = totalStaff > 0 ? deactivatedCount / totalStaff : 0;

  const activeDash = activeRatio * semiCircumference;
  const deactivatedDash = deactivatedRatio * semiCircumference;

  return (
    <Card className={`bg-white dark:bg-card rounded-2xl border border-border/70 shadow-md p-5 flex flex-col justify-between font-poppins min-w-0 ${className}`}>
      {/* Header */}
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
            aria-label="Download staff status data"
          >
            <Download size={16} strokeWidth={2.2} />
          </button>
        )}
      </div>

      {/* 180° Precision Semi-Donut Gauge (The arch dome fully covers the total count inside) */}
      <div className="w-full flex items-center justify-center my-auto py-1">
        {isLoading ? (
          <div className="w-28 h-28 rounded-full border-4 border-muted animate-pulse" />
        ) : (
          <div className="relative w-44 sm:w-48 max-w-full flex items-center justify-center">
            <svg viewBox="0 0 180 95" className="w-full h-auto overflow-visible">
              {/* Active Segment Arc */}
              <path
                d="M 26 80 A 64 64 0 0 1 154 80"
                fill="none"
                stroke={COLOR_ACTIVE}
                strokeWidth="14"
                strokeDasharray={`${activeDash} ${semiCircumference}`}
                strokeLinecap="butt"
              />

              {/* Deactivated Segment Arc (Starts seamlessly where active ends) */}
              <path
                d="M 26 80 A 64 64 0 0 1 154 80"
                fill="none"
                stroke={COLOR_DEACTIVATED}
                strokeWidth="14"
                strokeDasharray={`${deactivatedDash} ${semiCircumference}`}
                strokeDashoffset={-activeDash}
                strokeLinecap="butt"
              />

              {/* Centered Total Count & Label Enclosed Completely Inside Arch Dome */}
              <text
                x="90"
                y="60"
                textAnchor="middle"
                className="text-2xl font-bold fill-foreground font-poppins"
                style={{ fontSize: '26px', fontWeight: 800 }}
              >
                {totalStaff}
              </text>
              <text
                x="90"
                y="76"
                textAnchor="middle"
                className="text-[11px] font-normal fill-muted-foreground font-poppins"
                style={{ fontSize: '11px' }}
              >
                {t('totalStaff')}
              </text>
            </svg>
          </div>
        )}
      </div>

      {/* Status Breakdown in 2 Separate Rows (No Border) */}
      <div className="w-full flex flex-col gap-2 pt-1 text-xs">
        {/* Active Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: COLOR_ACTIVE }} />
            <span className="text-muted-foreground font-medium text-xs">{t('active')}</span>
          </div>
          <span className="font-semibold text-foreground text-xs">
            {activeCount} <span className="text-[10px] font-normal text-muted-foreground">({activePct}%)</span>
          </span>
        </div>

        {/* Deactivated Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: COLOR_DEACTIVATED }} />
            <span className="text-muted-foreground font-medium text-xs">{t('deactivated')}</span>
          </div>
          <span className="font-semibold text-foreground text-xs">
            {deactivatedCount} <span className="text-[10px] font-normal text-muted-foreground">({deactivatedPct}%)</span>
          </span>
        </div>
      </div>
    </Card>
  );
}
