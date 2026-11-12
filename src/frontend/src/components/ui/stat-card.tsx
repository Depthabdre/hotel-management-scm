import React from 'react';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { cn } from '@/lib/utils';

export interface StatCardProps {
  percentage: number;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor?: string;
  trend?: string;
  trendType?: 'up' | 'down' | 'neutral';
  isLoading?: boolean;
  className?: string;
}

export function StatCard({
  percentage,
  label,
  icon,
  trend = '+2.4%',
  trendType = 'up',
  isLoading = false,
  className,
}: StatCardProps) {
  return (
    <div className={cn('flex-1 min-w-[170px]', className)}>
      <KpiCard
        title={label}
        value={isLoading ? '...' : `${percentage}%`}
        trend={trend}
        trendType={trendType}
        icon={icon}
        badgeColor="#d9f99d"
      />
    </div>
  );
}
