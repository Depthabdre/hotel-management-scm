'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { TrendingUp } from 'lucide-react';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
} from '@/components/ui/chart';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { useTranslations, useLocale } from 'next-intl';
import { formatDate } from '@/lib/i18n/formatters';
import { toEthiopianDate } from '@/lib/i18n/ethiopianDate';

export interface RevenueDataPoint {
  date: string;
  revenue: number;
}

export interface RevenuePerformanceChartProps {
  title?: string;
  subtitle?: string;
  data?: RevenueDataPoint[];
  isLoading?: boolean;
  granularity?: 'day' | 'week' | 'month';
  className?: string;
}

const chartConfig = {
  revenue: {
    label: 'Revenue',
    color: '#d9f99d',
  },
} satisfies ChartConfig;

function calculateNiceTicks(data: RevenueDataPoint[], targetTickCount = 5) {
  const maxVal = Math.max(...data.map((d) => d.revenue), 1000);
  const targetMax = maxVal * 1.15;
  const rawStep = targetMax / (targetTickCount - 1);

  const exponent = Math.floor(Math.log10(rawStep));
  const magnitude = Math.pow(10, exponent);
  const normalized = rawStep / magnitude;

  let niceFraction: number;
  if (normalized <= 1) niceFraction = 1;
  else if (normalized <= 2) niceFraction = 2;
  else if (normalized <= 3.5) niceFraction = 3.5;
  else if (normalized <= 5) niceFraction = 5;
  else niceFraction = 10;

  const niceStep = niceFraction * magnitude;

  const ticks: number[] = [];
  for (let i = 0; i < targetTickCount; i++) {
    ticks.push(i * niceStep);
  }

  const upperDomain = niceStep * (targetTickCount - 1);
  return { ticks, upperDomain };
}

export function RevenuePerformanceChart({
  title,
  subtitle,
  data = [],
  isLoading = false,
  granularity = 'day',
  className,
}: RevenuePerformanceChartProps) {
  const locale = useLocale();
  const t = useTranslations('Dashboard');

  const chartTitle = title || t('revenuePerformance');
  const chartSubtitle = subtitle || t('revenuePerformanceSubtitle');

  const hasData = data && data.length > 0;

  const { ticks, upperDomain } = calculateNiceTicks(hasData ? data : [{ date: '', revenue: 1000 }], 5);

  const formatCurrencyTick = (val: number) => {
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `${(val / 1000).toFixed(0)}K`;
    return `${val}`;
  };

  const renderXAxisTick = (props: { x?: number; y?: number; payload?: { value?: string | number; index?: number } }) => {
    const { x = 0, y = 0, payload } = props || {};
    if (!payload || payload.value === undefined) return <g />;

    let text = String(payload.value);
    let isMuted = false;

    try {
      const d = new Date(payload.value);
      if (!isNaN(d.getTime())) {
        if (granularity === 'day') {
          let daysDiff = 1;
          if (data && data.length > 1) {
            const firstD = new Date(data[0].date);
            const lastD = new Date(data[data.length - 1].date);
            if (!isNaN(firstD.getTime()) && !isNaN(lastD.getTime())) {
              daysDiff = Math.abs(lastD.getTime() - firstD.getTime()) / (1000 * 3600 * 24);
            }
          }
          if (daysDiff <= 7) {
            const eth = locale === 'am' ? toEthiopianDate(d) : null;
            if (eth) {
              text = eth.dayName;
            } else {
              text = format(d, 'EEE'); // Mon, Tue, Wed, Thu, Fri, Sat, Sun
            }
          } else if (daysDiff <= 14) {
            const eth = locale === 'am' ? toEthiopianDate(d) : null;
            if (eth) {
              text = `${eth.dayName} ${eth.day}`;
            } else {
              text = format(d, 'EEE dd');
            }
          } else {
            const eth = locale === 'am' ? toEthiopianDate(d) : null;
            if (eth) {
              text = `${eth.monthName} ${eth.day}`;
            } else {
              text = format(d, 'MMM dd');
            }
            isMuted = true;
          }
        } else if (granularity === 'week') {
          const eth = locale === 'am' ? toEthiopianDate(d) : null;
          if (eth) {
            text = `${eth.monthName} ${eth.day}`;
          } else {
            text = format(d, 'MMM dd');
          }
        } else if (granularity === 'month') {
          if (payload.index !== undefined && payload.index % 2 === 1) {
            return <g />;
          }
          const eth = locale === 'am' ? toEthiopianDate(d) : null;
          if (eth) {
            text = eth.monthName;
          } else {
            text = format(d, 'MMM');
          }
        }
      }
    } catch {
      text = String(payload.value);
    }

    return (
      <g transform={`translate(${x},${y})`}>
        <text
          x={0}
          y={0}
          dy={12}
          textAnchor="middle"
          fontSize={11}
          fontFamily="Poppins"
          fill="var(--muted-foreground)"
          fontWeight={isMuted ? 400 : 500}
        >
          {text}
        </text>
      </g>
    );
  };

  return (
    <Card
      className={cn(
        'bg-card rounded-[24px] border border-border/50 shadow-sm p-6 w-full flex flex-col justify-between h-[340px]',
        className
      )}
    >
      <CardHeader className="p-0 pb-2 flex flex-col shrink-0 space-y-1">
        <CardTitle className="text-base font-semibold tracking-tight text-foreground font-poppins">
          {chartTitle}
        </CardTitle>
        {chartSubtitle && (
          <CardDescription className="text-sm font-normal text-muted-foreground mt-0 font-poppins">
            {chartSubtitle}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="p-0 w-full h-[240px] my-auto flex flex-col justify-center">
        {isLoading ? (
          <div className="w-full h-full flex flex-col justify-end gap-2 p-2">
            <div className="w-full h-40 bg-muted animate-pulse rounded-lg" />
          </div>
        ) : hasData ? (
          <ChartContainer config={chartConfig} className="h-full w-full">
            <BarChart data={data} margin={{ top: 15, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="0" vertical={false} stroke="var(--border)" opacity={0.6} />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                padding={{ left: 16, right: 16 }}
                interval={granularity === 'month' || (granularity === 'day' && data.length <= 14) ? 0 : 'preserveEnd'}
                minTickGap={10}
                tick={renderXAxisTick}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: 'var(--muted-foreground)', fontFamily: 'Poppins' }}
                tickFormatter={formatCurrencyTick}
                ticks={ticks}
                domain={[0, upperDomain]}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(val) => {
                      try {
                        const d = new Date(val);
                        if (isNaN(d.getTime())) return val;
                        if (locale === 'am') {
                          if (granularity === 'day') return formatDate(d, locale, { format: 'full' });
                          if (granularity === 'week') return `የ${formatDate(d, locale, { format: 'medium' })} ሳምንት`;
                          return formatDate(d, locale, { format: 'monthYear' });
                        }
                        if (granularity === 'day') return format(d, 'EEEE, MMM dd, yyyy');
                        if (granularity === 'week') return `Week of ${format(d, 'MMM dd, yyyy')}`;
                        return format(d, 'MMMM yyyy');
                      } catch {
                        return val;
                      }
                    }}
                    formatter={(val) => [
                      `${Number(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${locale === 'am' ? 'ብር' : 'ETB'}`,
                      t('totalRevenue'),
                    ]}
                  />
                }
              />
              <Bar
                dataKey="revenue"
                fill="var(--color-revenue)"
                radius={[4, 4, 0, 0]}
                barSize={granularity === 'month' ? 28 : granularity === 'week' ? 24 : 18}
              />
            </BarChart>
          </ChartContainer>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center py-6 space-y-2 font-poppins">
            <div className="w-12 h-12 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center shrink-0">
              <TrendingUp className="w-6 h-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              {t('revenuePerformance')}
            </p>
            <p className="text-xs text-muted-foreground max-w-[250px] leading-relaxed">
              {t('revenuePerformanceSubtitle')}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
