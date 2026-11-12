// frontend/src/components/reports/GuestSatisfactionCard.tsx
'use client';

import React from 'react';
import { Download, Star } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useTranslations } from 'next-intl';
import { GuestSatisfactionData, GuestSatisfactionCategory } from '@/types/reports';

interface GuestSatisfactionCardProps {
  data?: GuestSatisfactionData;
  isLoading?: boolean;
  onExport?: () => void;
  className?: string;
}

const DEFAULT_CATEGORIES: GuestSatisfactionCategory[] = [
  { key: 'staffService', label: 'Staff Service', score: 4.7 },
  { key: 'serviceQuality', label: 'Service Quality', score: 4.6 },
  { key: 'facilities', label: 'Facilities', score: 4.3 },
  { key: 'valueForMoney', label: 'Value for Money', score: 4.4 },
  { key: 'cleanliness', label: 'Cleanliness', score: 4.7 },
];

interface StarRatingProps {
  score: number;
  maxScore?: number;
  size?: number;
  className?: string;
}

/**
 * Industry-standard double-layer Star Rating component using CSS clip-path inset.
 * Guarantees a continuous 100% sharp gold outline (#eab308) across empty, full,
 * and fractional stars, while dynamically shading filled portions to exact sub-pixel precision.
 */
function StarRating({ score, maxScore = 5, size = 16, className = '' }: StarRatingProps) {
  const clampedScore = Math.max(0, Math.min(maxScore, score));
  const fillPercent = (clampedScore / maxScore) * 100;
  const clipInsetRight = Math.max(0, 100 - fillPercent);

  return (
    <div
      className={`relative inline-flex items-center gap-1 shrink-0 ${className}`}
      role="img"
      aria-label={`${clampedScore.toFixed(1)} out of ${maxScore} stars`}
    >
      {/* 1. Base Layer: 5 Gold-Outlined Transparent Stars (Always provides complete gold border) */}
      <div className="flex items-center gap-1 text-[#eab308]">
        {Array.from({ length: maxScore }).map((_, i) => (
          <Star
            key={i}
            size={size}
            stroke="#eab308"
            strokeWidth={1.6}
            fill="transparent"
            className="shrink-0"
          />
        ))}
      </div>

      {/* 2. Foreground Layer: 5 Solid Gold-Filled Stars dynamically clipped by exact percentage */}
      <div
        className="absolute top-0 left-0 flex items-center gap-1 text-[#eab308] pointer-events-none overflow-hidden"
        style={{ clipPath: `inset(0 ${clipInsetRight.toFixed(1)}% 0 0)` }}
      >
        {Array.from({ length: maxScore }).map((_, i) => (
          <Star
            key={i}
            size={size}
            stroke="#eab308"
            strokeWidth={1.6}
            fill="#eab308"
            className="shrink-0"
          />
        ))}
      </div>
    </div>
  );
}

export function GuestSatisfactionCard({
  data,
  isLoading,
  onExport,
  className = '',
}: GuestSatisfactionCardProps) {
  const t = useTranslations('Reports.guestSatisfaction');

  const hasScore = data && data.overallScore !== null && data.overallScore !== undefined;
  const overallScore = hasScore ? data.overallScore?.toFixed(1) : '--';
  const rawScore = hasScore ? Number(data.overallScore) : 0;
  const categories = data?.categories !== undefined ? data.categories : DEFAULT_CATEGORIES;

  return (
    <Card className={`bg-white dark:bg-card rounded-2xl border border-border/70 shadow-md p-5 flex flex-col justify-between font-poppins min-w-0 ${className}`}>
      {/* 1. Header with Title, Subtitle, and Primary Download Action */}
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
            aria-label="Download guest satisfaction data"
          >
            <Download size={16} strokeWidth={2.2} />
          </button>
        )}
      </div>

      {/* 2. Main Score Banner with Scalable Double-Layer Gold Star Rating */}
      <div className="flex items-baseline gap-3 my-1 shrink-0">
        <span className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
          {overallScore}
        </span>
        <StarRating score={rawScore} maxScore={5} size={16} />
        <span className="text-xs text-muted-foreground font-normal">
          {t('outOfFive')}
        </span>
      </div>

      {/* 3. Category Progress Bars */}
      <div className="flex-1 flex flex-col justify-center gap-2.5 my-auto pt-1 text-xs">
        {isLoading ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-4 bg-muted rounded-full w-full" />
            <div className="h-4 bg-muted rounded-full w-full" />
            <div className="h-4 bg-muted rounded-full w-full" />
            <div className="h-4 bg-muted rounded-full w-full" />
            <div className="h-4 bg-muted rounded-full w-full" />
          </div>
        ) : (
          categories.map((cat) => {
            const hasCatScore = cat.score !== null && cat.score !== undefined;
            const pct = hasCatScore ? Math.min(Math.max(((cat.score as number) / 5) * 100, 0), 100) : 0;
            const displayScore = hasCatScore ? Number(cat.score).toFixed(1) : '--';
            const label =
              cat.key === 'staffService'
                ? t('staffService')
                : cat.key === 'serviceQuality'
                  ? t('serviceQuality')
                  : cat.key === 'facilities'
                    ? t('facilities')
                    : cat.key === 'valueForMoney'
                      ? t('valueForMoney')
                      : cat.key === 'cleanliness'
                        ? t('cleanliness')
                        : cat.label;

            return (
              <div key={cat.key} className="flex flex-col gap-1 w-full">
                {/* Row 1: Label on left, Value (e.g. 4.7 or --) on right */}
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-muted-foreground truncate text-[11px] sm:text-xs">
                    {label}
                  </span>
                  <span className="font-semibold text-foreground shrink-0 text-xs">
                    {displayScore}
                  </span>
                </div>

                {/* Row 2: Full-width Progress Bar */}
                <div className="w-full h-1.5 sm:h-2 bg-secondary/60 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#D9F99D] dark:bg-[#D9F99D] transition-all duration-700 ease-out"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
