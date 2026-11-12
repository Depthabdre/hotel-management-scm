'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { PieChart, Pie, Cell } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
} from '@/components/ui/chart';
import { RoomStats } from '@/types/rooms';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';

export interface OccupancyOverviewData {
  occupied: number;
  available: number;
  cleaning: number;
  maintenance: number;
  outOfOrder: number;
}

export interface OccupancyPieChartProps {
  title?: string;
  stats?: RoomStats;
  overviewData?: OccupancyOverviewData;
  isLoading?: boolean;
  className?: string;
}

const chartConfig = {
  occupied: { label: 'Occupied', color: '#84cc16' },
  available: { label: 'Available', color: '#a3e635' },
  cleaning: { label: 'Cleaning', color: '#bef264' },
  maintenance: { label: 'Maintenance', color: '#d9f99d' },
  outOfOrder: { label: 'Out of Order', color: '#ecfccb' },
} satisfies ChartConfig;

export function OccupancyPieChart({
  title,
  stats,
  overviewData,
  isLoading = false,
  className,
}: OccupancyPieChartProps) {
  const t = useTranslations('Dashboard');
  const tEnums = useTranslations('Enums');

  // Use overviewData percentages if available from contract, otherwise compute from stats
  const availablePct = overviewData?.available ?? (stats ? Math.round((stats.available / (stats.total || 1)) * 100) : 0);
  const occupiedPct = overviewData?.occupied ?? (stats ? Math.round((stats.occupied / (stats.total || 1)) * 100) : 0);
  const cleaningPct = overviewData?.cleaning ?? (stats ? Math.round((stats.cleaning / (stats.total || 1)) * 100) : 0);
  const maintenancePct = overviewData?.maintenance ?? (stats ? Math.round((stats.maintenance / (stats.total || 1)) * 100) : 0);
  const outOfOrderPct = overviewData?.outOfOrder ?? (stats ? Math.round((stats.outOfOrder / (stats.total || 1)) * 100) : 0);

  const totalRooms = stats?.total ?? 0;

  const rawItems = [
    { name: tEnums('RoomStatus.OCCUPIED'), val: occupiedPct, color: '#84cc16', key: 'occupied' },
    { name: tEnums('RoomStatus.AVAILABLE'), val: availablePct, color: '#a3e635', key: 'available' },
    { name: tEnums('RoomStatus.CLEANING'), val: cleaningPct, color: '#bef264', key: 'cleaning' },
    { name: tEnums('RoomStatus.MAINTENANCE'), val: maintenancePct, color: '#d9f99d', key: 'maintenance' },
    { name: tEnums('RoomStatus.OUT_OF_ORDER'), val: outOfOrderPct, color: '#ecfccb', key: 'outOfOrder' },
  ];

  const legendItems = rawItems.map((item) => ({
    ...item,
    pct: `${item.val}%`,
  }));

  const chartSlices = rawItems.filter((item) => item.val > 0);

  return (
    <Card
      className={cn(
        'bg-card rounded-[24px] border border-border/50 shadow-sm p-6 w-full flex flex-col justify-between h-[395px]',
        className
      )}
    >
      <CardHeader className="p-0 pb-1 flex flex-row items-center justify-between shrink-0">
        <CardTitle className="text-base font-semibold tracking-tight text-foreground">
          {title || t('occupancyOverview')}
        </CardTitle>
      </CardHeader>

      <CardContent className="p-0 flex flex-col items-center justify-between h-full my-auto w-full space-y-2">
        {isLoading ? (
          <div className="w-full h-48 bg-muted animate-pulse rounded-xl" />
        ) : (
          <>
            {/* Donut Chart */}
            <div className="w-[180px] h-[180px] relative flex items-center justify-center shrink-0 my-1">
              <ChartContainer config={chartConfig} className="h-full w-full">
                <PieChart>
                  <ChartTooltip wrapperStyle={{ zIndex: 100 }} content={<ChartTooltipContent hideLabel />} />
                  <Pie
                    data={chartSlices.length > 0 ? chartSlices : [{ name: 'None', val: 100, color: 'var(--muted)' }]}
                    innerRadius={58}
                    outerRadius={85}
                    dataKey="val"
                    startAngle={90}
                    endAngle={-270}
                    paddingAngle={0}
                  >
                    {(chartSlices.length > 0 ? chartSlices : [{ name: 'None', val: 100, color: 'var(--muted)' }]).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" strokeWidth={0} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              {/* Inner Center Text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10">
                <span className="text-2xl font-bold text-foreground tracking-tight">
                  {totalRooms}
                </span>
                <span className="text-[10px] uppercase font-semibold text-muted-foreground">
                  Total Rooms
                </span>
              </div>
            </div>

            {/* Legend List - Display all categories even when 0% */}
            <div className="flex flex-col gap-1 w-full text-xs">
              {legendItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-0.5">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-muted-foreground font-normal text-xs">
                      {item.name}
                    </span>
                  </div>
                  <span className="font-semibold text-foreground text-xs">
                    {item.pct}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
