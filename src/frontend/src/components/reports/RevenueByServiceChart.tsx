// frontend/src/components/reports/RevenueByServiceChart.tsx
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
import { RevenueByServiceData, RevenueByServicePoint, ServiceSeriesMeta } from '@/types/reports';
import { formatCurrencyUnit, formatDate } from '@/lib/i18n/formatters';

interface RevenueByServiceChartProps {
  data?: RevenueByServiceData | RevenueByServicePoint[];
  isLoading?: boolean;
  onExport?: () => void;
  tick?: React.ComponentProps<typeof XAxis>['tick'];
  padding?: { left: number; right: number };
  interval?: number | 'preserveStart' | 'preserveEnd' | 'preserveStartEnd';
  className?: string;
}

const DEFAULT_SERVICE_PALETTE = [
  '#f59e0b', // Room - Amber
  '#10b981', // Dining - Emerald
  '#3b82f6', // Spa - Blue
  '#ec4899', // Laundry - Pink
  '#8b5cf6', // Transport - Purple
];

const DEFAULT_SERVICES: ServiceSeriesMeta[] = [
  { key: 'roomAccommodation', name: 'Room Accommodation', color: '#f59e0b' },
  { key: 'foodAndBeverage', name: 'Food & Beverage', color: '#10b981' },
  { key: 'laundryService', name: 'Laundry Service', color: '#ec4899' },
  { key: 'spaAndWellness', name: 'Spa & Wellness', color: '#3b82f6' },
  { key: 'others', name: 'Others', color: '#8b5cf6' },
];

const DEFAULT_POINTS: RevenueByServicePoint[] = [];

export function RevenueByServiceChart({
  data,
  isLoading,
  onExport,
  tick,
  padding,
  interval,
  className = '',
}: RevenueByServiceChartProps) {
  const locale = useLocale();
  const t = useTranslations('Reports.revenueByService');

  const points: RevenueByServicePoint[] = Array.isArray(data)
    ? data
    : data?.data && data.data.length > 0
    ? data.data
    : DEFAULT_POINTS;

  const rawServices: ServiceSeriesMeta[] = !Array.isArray(data) && data?.services && data.services.length > 0
    ? data.services
    : DEFAULT_SERVICES;

  const services = rawServices.map((s, idx) => ({
    key: s.key,
    name: s.name,
    color: s.color || DEFAULT_SERVICE_PALETTE[idx % DEFAULT_SERVICE_PALETTE.length],
  }));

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
            className="p-1 rounded-full text-primary hover:text-primary-hover hover:bg-primary/10 transition-colors cursor-pointer self-start"
            aria-label="Download revenue by service data"
          >
            <Download size={16} strokeWidth={2.2} />
          </button>
        )}
      </div>

      {/* Dynamic Services Legend */}
      <div className="flex items-center gap-3 sm:gap-4 flex-wrap mb-3 text-[11px] sm:text-xs">
        {services.map((service) => {
          const k = service.key.toLowerCase();
          const label =
            k.includes('room')
              ? t('roomAccommodation')
              : k.includes('dining') || k.includes('food') || k.includes('beverage')
              ? t('foodAndBeverage')
              : k.includes('spa') || k.includes('wellness')
              ? t('spaAndWellness')
              : k.includes('laundry')
              ? t('laundryService')
              : k.includes('other') || k.includes('transport')
              ? t('others')
              : service.name;

          return (
            <div key={service.key} className="flex items-center gap-1.5">
              <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: service.color }} />
              <span className="text-muted-foreground font-medium">{label}</span>
            </div>
          );
        })}
      </div>

      {/* Multi-Line Chart with Exact X-Axis Padding & Interval Parity */}
      <div className="w-full h-[220px] sm:h-[240px] my-auto">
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
                    <div className="rounded-xl border border-border/80 bg-popover/95 p-3 shadow-xl backdrop-blur-md text-xs font-poppins min-w-[140px]">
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
              {services.map((service) => (
                <Line
                  key={service.key}
                  type="monotone"
                  dataKey={service.key}
                  name={service.name}
                  stroke={service.color}
                  strokeWidth={1.8}
                  dot={{ r: 2.5, fill: service.color, stroke: service.color }}
                  activeDot={{ r: 4.5, fill: service.color, stroke: '#fff', strokeWidth: 1.5 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
