'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { PieChart, Pie, Cell } from 'recharts';
import { AlertCircle } from 'lucide-react';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
} from '@/components/ui/chart';
import { cn } from '@/lib/utils';
import { SystemLogsSummaryData } from '@/types/systemLogs';
import { useTranslations } from 'next-intl';

export interface LegacySystemLogStats {
  forbidden?: number;
  unauthorized?: number;
  badRequest?: number;
  notFound?: number;
  serverError?: number;
  other?: number;
  total?: number;
}

export type SystemLogStats = LegacySystemLogStats;

export interface SystemLogsPieChartProps {
  title?: string;
  logStats?: SystemLogsSummaryData | LegacySystemLogStats;
  isLoading?: boolean;
  className?: string;
}

const chartConfig = {
  forbidden: { label: 'Forbidden', color: '#fca5a5' },
  unauthorized: { label: 'Unauthorized', color: '#eab308' },
  badRequest: { label: 'Bad Request', color: '#ca8a04' },
  notFound: { label: 'Not Found', color: '#93c5fd' },
  serverError: { label: 'Server Error', color: '#ef4444' },
} satisfies ChartConfig;

export function SystemLogsPieChart({
  title,
  logStats,
  isLoading = false,
  className,
}: SystemLogsPieChartProps) {
  const t = useTranslations('Dashboard');

  const total = logStats?.total ?? 0;

  const counts = logStats && 'counts' in logStats ? logStats.counts : (logStats as LegacySystemLogStats | undefined);
  const percentages = logStats && 'percentages' in logStats ? logStats.percentages : undefined;

  const forbiddenPct = percentages?.forbidden ?? counts?.forbidden ?? 0;
  const unauthorizedPct = percentages?.unauthorized ?? counts?.unauthorized ?? 0;
  const badRequestPct = percentages?.badRequest ?? counts?.badRequest ?? 0;
  const notFoundPct = percentages?.notFound ?? counts?.notFound ?? 0;
  const serverErrorPct = percentages?.serverError ?? counts?.serverError ?? 0;

  const legendItems = [
    { name: 'Forbidden', val: forbiddenPct, color: '#fca5a5', pct: `${forbiddenPct}%` },
    { name: 'Unauthorized', val: unauthorizedPct, color: '#eab308', pct: `${unauthorizedPct}%` },
    { name: 'Bad Request', val: badRequestPct, color: '#ca8a04', pct: `${badRequestPct}%` },
    { name: 'Not Found', val: notFoundPct, color: '#93c5fd', pct: `${notFoundPct}%` },
    { name: 'Server Error', val: serverErrorPct, color: '#ef4444', pct: `${serverErrorPct}%` },
  ];

  return (
    <Card
      className={cn(
        'bg-card rounded-[24px] border border-border/50 shadow-sm p-6 w-full flex flex-col justify-between h-[340px]',
        className
      )}
    >
      <CardHeader className="p-0 pb-1 flex flex-row items-center justify-between shrink-0">
        <CardTitle className="text-base font-semibold tracking-tight text-foreground">
          {title || t('systemActivity')}
        </CardTitle>
      </CardHeader>

      <CardContent className="p-0 flex flex-col items-center justify-center flex-1 h-full w-full">
        {isLoading ? (
          <div className="w-full h-48 bg-muted animate-pulse rounded-xl" />
        ) : logStats ? (
          <div className="flex flex-row items-center justify-between gap-2 w-full h-full px-1 sm:px-2">
            {/* Left Column: Scaled Donut Ring */}
            <div className="flex-1 flex items-center justify-center min-w-0">
              <div className="w-[140px] h-[140px] relative flex items-center justify-center shrink-0">
                <ChartContainer config={chartConfig} className="h-full w-full">
                  <PieChart>
                    <ChartTooltip wrapperStyle={{ zIndex: 100 }} content={<ChartTooltipContent hideLabel />} />
                    <Pie
                      data={legendItems}
                      innerRadius={42}
                      outerRadius={62}
                      dataKey="val"
                      startAngle={90}
                      endAngle={-270}
                      paddingAngle={0}
                    >
                      {legendItems.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" strokeWidth={0} />
                      ))}
                    </Pie>
                  </PieChart>
                </ChartContainer>
                {/* Inner Center Text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10">
                  <span className="text-xl font-bold text-foreground tracking-tight leading-none">
                    {total}
                  </span>
                  <span className="text-[9px] uppercase font-semibold text-muted-foreground mt-1">
                    Total Logs
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Fluid Legend List */}
            <div className="flex-1 min-w-0 flex flex-col justify-center space-y-1.5 pl-2 sm:pl-3">
              {legendItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between gap-1 py-0.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-muted-foreground font-normal text-xs truncate">
                      {item.name}
                    </span>
                  </div>
                  <span className="font-semibold text-foreground text-xs shrink-0">
                    {item.pct}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Empty State when logStats is undefined */
          <div className="flex flex-col items-center justify-center h-full text-center py-6 space-y-2">
            <div className="w-12 h-12 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center shrink-0">
              <AlertCircle className="w-6 h-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              No Logs Available
            </p>
            <p className="text-xs text-muted-foreground max-w-[200px] leading-relaxed">
              System log breakdown will appear once server metrics are available.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
