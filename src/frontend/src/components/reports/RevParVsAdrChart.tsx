// frontend/src/components/reports/RevParVsAdrChart.tsx
'use client';

import React from 'react';
import { Download } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useLocale, useTranslations } from 'next-intl';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { RevParVsAdrPoint } from '@/types/reports';
import { formatCurrencyUnit, formatDate } from '@/lib/i18n/formatters';

interface RevParVsAdrChartProps {
  data?: RevParVsAdrPoint[];
  isLoading?: boolean;
  onExport?: () => void;
  tick?: React.ComponentProps<typeof XAxis>['tick'];
  padding?: { left: number; right: number };
  interval?: number | 'preserveStart' | 'preserveEnd' | 'preserveStartEnd';
  className?: string;
}

const DEFAULT_POINTS: RevParVsAdrPoint[] = [];

export function RevParVsAdrChart({
  data,
  isLoading,
  onExport,
  tick,
  padding,
  interval,
  className = '',
}: RevParVsAdrChartProps) {
  const locale = useLocale();
  const t = useTranslations('Reports.revParVsAdr');

  const points = data && data.length > 0 ? data : DEFAULT_POINTS;

  const formatCompactMoney = (val?: number | string) => {
    const num = Number(val) || 0;
    const unit = formatCurrencyUnit(locale);
    if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M ${unit}`;
    if (num >= 1_000) return `${(num / 1_000).toFixed(0)}K`;
    return `${num}`;
  };

  return (
    <Card className={`bg-white dark:bg-card rounded-2xl border border-border/70 shadow-md p-5 flex flex-col justify-between font-poppins min-w-0 ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-2 shrink-0">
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
            className="p-1 rounded-full text-primary hover:text-primary-hover hover:bg-primary/10 transition-colors cursor-pointer self-start"
            aria-label="Download RevPAR vs ADR data"
          >
            <Download size={16} strokeWidth={2.2} />
          </button>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mb-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-[#10b981] dark:bg-emerald-400 shrink-0" />
          <span className="text-muted-foreground font-medium">{t('adr')}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-[#3b82f6] dark:bg-blue-400 shrink-0" />
          <span className="text-muted-foreground font-medium">{t('revPar')}</span>
        </div>
      </div>

      {/* Multi-Line Chart with Exact X-Axis Padding & Interval Parity */}
      <div className="w-full h-[210px] sm:h-[230px] my-auto">
        {isLoading ? (
          <div className="w-full h-full bg-muted/40 animate-pulse rounded-xl" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="0" vertical={false} stroke="var(--border)" opacity={0.6} />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                padding={padding || { left: 16, right: 16 }}
                interval={interval !== undefined ? interval : (points.length <= 14 ? 0 : 'preserveEnd')}
                minTickGap={10}
                tick={tick || { fontSize: 11, fill: 'var(--muted-foreground)', fontFamily: 'Poppins' }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: 'var(--muted-foreground)', fontFamily: 'Poppins' }}
                tickFormatter={formatCompactMoney}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  let formattedDateLabel = String(label);
                  try {
                    const d = new Date(label);
                    if (!isNaN(d.getTime())) {
                      formattedDateLabel = formatDate(d, locale, { format: 'full' });
                    }
                  } catch {
                    formattedDateLabel = String(label);
                  }

                  return (
                    <div className="rounded-xl border border-border/80 bg-popover/95 p-3 shadow-xl backdrop-blur-md text-xs font-poppins min-w-[130px]">
                      <p className="font-semibold text-foreground border-b border-border/50 pb-1.5 mb-1.5">
                        {formattedDateLabel}
                      </p>
                      <div className="flex flex-col gap-1">
                        {payload.map((entry, idx) => (
                          <div key={idx} className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="size-2 rounded-full"
                                style={{ backgroundColor: entry.color }}
                              />
                              <span className="text-muted-foreground capitalize">
                                {entry.name}:
                              </span>
                            </div>
                            <span className="font-bold text-foreground">
                              {Number(entry.value).toLocaleString()} {formatCurrencyUnit(locale)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }}
              />
              <Line
                type="monotone"
                dataKey="adr"
                name={t('adr')}
                stroke="#10b981"
                strokeWidth={1.8}
                dot={{ r: 2.5, fill: '#10b981', stroke: '#10b981' }}
                activeDot={{ r: 4.5, fill: '#10b981', stroke: '#fff', strokeWidth: 1.5 }}
              />
              <Line
                type="monotone"
                dataKey="revPar"
                name={t('revPar')}
                stroke="#3b82f6"
                strokeWidth={1.8}
                dot={{ r: 2.5, fill: '#3b82f6', stroke: '#3b82f6' }}
                activeDot={{ r: 4.5, fill: '#3b82f6', stroke: '#fff', strokeWidth: 1.5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
