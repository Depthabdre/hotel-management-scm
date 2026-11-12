// frontend/src/components/reports/RoomStatusDonutCard.tsx
'use client';

import React from 'react';
import { Download } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import { ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { RoomStatusDistributionData } from '@/types/reports';

interface RoomStatusDonutCardProps {
  data?: RoomStatusDistributionData;
  isLoading?: boolean;
  onExport?: () => void;
  className?: string;
}

// Exact Synchronized Color Tokens (100% parity across Donut slices & Legend dots in Light/Dark mode)
// Available: #BBF7D0
// Occupied: #DDD6FE
// Cleaning: #BFDBFE
// Maintenance: #FEF08A
// Out of order: #FECACA
const ROOM_STATUS_COLORS: Record<string, string> = {
  AVAILABLE: '#BBF7D0',
  OCCUPIED: '#DDD6FE',
  CLEANING: '#BFDBFE',
  MAINTENANCE: '#FEF08A',
  OUT_OF_ORDER: '#FECACA',
};

const DEFAULT_BREAKDOWN = [
  { status: 'AVAILABLE', label: 'Available', count: 0, percentage: 0 },
  { status: 'OCCUPIED', label: 'Occupied', count: 0, percentage: 0 },
  { status: 'CLEANING', label: 'Cleaning', count: 0, percentage: 0 },
  { status: 'MAINTENANCE', label: 'Maintenance', count: 0, percentage: 0 },
  { status: 'OUT_OF_ORDER', label: 'Out of order', count: 0, percentage: 0 },
];

export function RoomStatusDonutCard({
  data,
  isLoading,
  onExport,
  className = '',
}: RoomStatusDonutCardProps) {
  const t = useTranslations('Reports.roomStatusDistribution');

  const totalRooms = data ? data.totalRooms : 0;
  const breakdown = data?.breakdown !== undefined ? data.breakdown : DEFAULT_BREAKDOWN;

  const chartData = breakdown.map((item) => ({
    name: item.label,
    value: item.percentage,
    fill: ROOM_STATUS_COLORS[item.status] || '#BBF7D0',
  }));

  const validSlices = chartData.filter((d) => d.value > 0);
  const pieData = validSlices.length > 0 ? validSlices : [{ name: 'None', value: 1, fill: 'var(--empty-ring, #3a444c)' }];

  return (
    <Card
      className={cn(
        'bg-card rounded-[24px] border border-border/50 shadow-sm p-6 flex flex-col justify-between font-poppins min-w-0',
        className
      )}
    >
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
            className="p-1.5 rounded-full text-primary hover:text-primary-hover hover:bg-primary/10 transition-colors cursor-pointer"
            aria-label="Download room status data"
          >
            <Download size={16} strokeWidth={2.2} />
          </button>
        )}
      </div>

      {/* 2. Donut Ring Centered in First Row */}
      <div className="relative w-[170px] h-[170px] sm:w-[180px] sm:h-[180px] flex items-center justify-center mx-auto my-auto py-1 shrink-0">
        {isLoading ? (
          <div className="size-36 rounded-full border-4 border-muted animate-pulse" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={74}
                paddingAngle={0}
                dataKey="value"
                stroke="none"
                isAnimationActive={false}
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        )}

        {/* Center Count Overlay */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-2xl sm:text-3xl font-bold text-foreground leading-none tracking-tight">
            {totalRooms}
          </span>
          <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mt-1">
            {t('totalRooms')}
          </span>
        </div>
      </div>

      {/* 3. Second Row: Individual Full-Width Rows with Space Between */}
      <div className="w-full flex flex-col space-y-2.5 pt-3 pb-1 text-xs">
        {breakdown.map((item) => {
          const colorHex = ROOM_STATUS_COLORS[item.status] || '#BBF7D0';
          const label =
            item.status === 'AVAILABLE'
              ? t('available')
              : item.status === 'OCCUPIED'
              ? t('occupied')
              : item.status === 'CLEANING'
              ? t('cleaning')
              : item.status === 'MAINTENANCE'
              ? t('maintenance')
              : item.status === 'OUT_OF_ORDER'
              ? t('outOfOrder')
              : item.label;

          return (
            <div
              key={item.status}
              className="flex items-center justify-between gap-3 w-full py-0.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="size-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: colorHex }}
                />
                <span className="text-xs text-muted-foreground font-medium truncate">
                  {label}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-semibold text-foreground">
                  {item.count}
                </span>
                <span className="text-[11px] text-muted-foreground font-normal min-w-[32px] text-right">
                  ({item.percentage}%)
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
