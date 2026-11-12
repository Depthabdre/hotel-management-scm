import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface RadialEfficiencyChartProps {
  title?: string;
  percentage?: number;
  completedCount?: number;
  totalCount?: number;
  subtitle?: string;
  className?: string;
}

export function RadialEfficiencyChart({
  title = 'Efficiency Rate',
  percentage = 88,
  completedCount,
  totalCount,
  subtitle = 'Housekeeping & Maintenance',
  className,
}: RadialEfficiencyChartProps) {
  const radius = 70;
  const strokeWidth = 14;
  const normalizedRadius = radius - strokeWidth * 0.5;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <Card
      className={cn(
        'bg-card rounded-(--radius-large,24px) border border-border shadow-(--shadow-card-shadow) p-5 sm:p-6 w-full flex flex-col justify-between items-center text-center',
        className
      )}
    >
      <CardHeader className="p-0 pb-2 w-full flex flex-col items-center">
        <CardTitle className="text-base sm:text-lg font-semibold tracking-tight text-foreground">
          {title}
        </CardTitle>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </CardHeader>

      <CardContent className="p-0 my-2 flex flex-col items-center justify-center relative">
        <svg height={radius * 2} width={radius * 2} className="rotate-[-90deg]">
          {/* Background Ring */}
          <circle
            stroke="var(--border)"
            fill="transparent"
            strokeWidth={strokeWidth}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
            opacity={0.4}
          />
          {/* Active Progress Arc */}
          <circle
            stroke="#84cc16"
            fill="transparent"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference + ' ' + circumference}
            style={{ strokeDashoffset, transition: 'stroke-dashoffset 0.5s ease-in-out' }}
            strokeLinecap="round"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
        </svg>

        {/* Inner Score Badge */}
        <div className="absolute flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tracking-tight text-foreground">{percentage}%</span>
          <span className="text-[10px] text-muted-foreground font-medium">Completed</span>
        </div>
      </CardContent>

      {completedCount !== undefined && totalCount !== undefined && (
        <div className="text-xs text-muted-foreground font-medium">
          <span className="text-foreground font-semibold">{completedCount}</span> of{' '}
          <span className="text-foreground font-semibold">{totalCount}</span> tasks done
        </div>
      )}
    </Card>
  );
}
