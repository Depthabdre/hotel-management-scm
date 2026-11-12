import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export interface KpiCardProps {
  title: string;
  value: string | number;
  fullValue?: string;
  subtext?: string;
  trend?: string;
  trendType?: 'up' | 'down' | 'neutral';
  icon: React.ComponentType<{ className?: string }>;
  badgeColor?: string;
  className?: string;
}

export function KpiCard({
  title,
  value,
  fullValue,
  subtext,
  trend,
  trendType = 'up',
  icon: Icon,
  badgeColor = '#d9f99d',
  className,
}: KpiCardProps) {
  const valueStr = String(value);

  return (
    <TooltipProvider delayDuration={150}>
      <Card
        className={cn(
          'bg-card rounded-3xl border border-border/60 shadow-sm p-5 md:p-6 transition-all duration-200 hover:shadow-md flex flex-col justify-between h-[168px] sm:h-[176px]',
          className
        )}
      >
        <CardContent className="p-0 flex flex-col justify-between h-full w-full">
          {/* Row 1: Top Icon Bubble + Trend Pill Badge */}
          <div className="flex items-center justify-between w-full">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center transition-transform hover:scale-105 shrink-0"
              style={{ backgroundColor: badgeColor }}
            >
              <Icon className="w-4 h-4 text-[#171717]" />
            </div>

            {trend && (
              <div
                className={cn(
                  'inline-flex items-center justify-center h-8 px-3.5 rounded-full text-xs font-medium font-poppins shrink-0',
                  trendType === 'up' && 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border dark:border-emerald-800/50',
                  trendType === 'down' && 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 dark:border dark:border-rose-800/50',
                  trendType === 'neutral' && 'bg-secondary text-foreground'
                )}
              >
                <span>{trend}</span>
              </div>
            )}
          </div>

          {/* Row 2: Title Label with Hover Tooltip */}
          <div className="pt-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <p className="text-xs sm:text-sm font-normal text-muted-foreground truncate cursor-help">
                  {title}
                </p>
              </TooltipTrigger>
              <TooltipContent side="top" className="bg-popover text-popover-foreground text-xs p-2 rounded-lg shadow-md border z-[10000]">
                {title}
              </TooltipContent>
            </Tooltip>
          </div>

          {/* Row 3: Metric Value & Subtext */}
          <div className="flex items-baseline justify-between gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <h3 className="font-semibold text-xl sm:text-2xl text-foreground tracking-tight font-poppins shrink-0 cursor-pointer">
                  {valueStr}
                </h3>
              </TooltipTrigger>
              {fullValue && (
                <TooltipContent side="bottom" className="bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs px-2.5 py-1 rounded-md shadow-md z-[10000] font-mono">
                  {fullValue}
                </TooltipContent>
              )}
            </Tooltip>

            {subtext && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-xs text-muted-foreground font-normal shrink-0 truncate max-w-[120px] cursor-help">
                    {subtext}
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top" className="bg-popover text-popover-foreground text-xs p-2 rounded-lg shadow-md border z-[10000]">
                  {subtext}
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}
