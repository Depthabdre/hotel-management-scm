'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useTranslations } from 'next-intl';

export interface TaskSummaryData {
  pending: number;
  done: number;
  cleaning?: number;
  maintenance?: number;
  total?: number;
}

export interface TaskSummaryPieChartProps {
  summary?: TaskSummaryData;
  isLoading?: boolean;
  className?: string;
}

export function TaskSummaryPieChart({ summary, isLoading, className }: TaskSummaryPieChartProps) {
  const t = useTranslations('Dashboard');

  const pendingCount = summary?.pending ?? 12;
  const doneCount = summary?.done ?? 3;
  const maintenanceCount = summary?.maintenance ?? 15;
  const totalCount = summary?.total ?? (pendingCount + doneCount + maintenanceCount);

  const maintenancePct = totalCount > 0 ? Math.round((maintenanceCount / totalCount) * 100) : 65;
  const donePct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 25;
  const pendingPct = totalCount > 0 ? Math.round((pendingCount / totalCount) * 100) : 10;

  const chartData = [
    { name: t('maintenanceIssue'), value: maintenanceCount, color: '#fecaca' },
    { name: t('taskCompleted'), value: doneCount, color: '#ecfccb' },
    { name: t('pending'), value: pendingCount, color: '#f7fee7' },
  ];

  return (
    <Card className={`bg-card rounded-[24px] border border-border/50 shadow-sm p-6 w-full flex flex-col justify-between h-[340px] ${className || ''}`}>
      <CardHeader className="p-0 pb-2 flex flex-row items-center justify-between shrink-0">
        <CardTitle className="text-base font-semibold tracking-tight text-foreground">
          {t('taskSummary')}
        </CardTitle>
      </CardHeader>

      <CardContent className="p-0 flex flex-col flex-1 min-h-0 w-full justify-center">
        {isLoading ? (
          <div className="w-full h-full bg-muted animate-pulse rounded-xl" />
        ) : (
          /* Pure 2-column flexbox layout distribution */
          <div className="flex flex-row items-center justify-around w-full h-full">
            {/* Left Column: Donut Pie Chart with Centered Metric */}
            <div className="flex-1 flex items-center justify-center min-w-0">
              <div className="relative w-[210px] h-[210px] flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={68}
                      outerRadius={98}
                      startAngle={90}
                      endAngle={-270}
                      dataKey="value"
                      stroke="none"
                      isAnimationActive={false}
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>

                {/* Center text overlay */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-bold tracking-tight text-foreground leading-none">
                    {pendingCount}
                  </span>
                  <span className="text-xs font-normal text-muted-foreground mt-1">
                    {t('pending')}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Legend List */}
            <div className="w-[180px] sm:w-[210px] shrink-0 flex flex-col justify-center space-y-4 pl-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-[#fecaca] shrink-0" />
                  <span className="text-xs font-medium text-muted-foreground truncate">{t('maintenanceIssue')}</span>
                </div>
                <span className="text-xs font-bold text-foreground ml-1">{maintenancePct}%</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-[#ecfccb] shrink-0" />
                  <span className="text-xs font-medium text-muted-foreground truncate">{t('taskCompleted')}</span>
                </div>
                <span className="text-xs font-bold text-foreground ml-1">{donePct}%</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-[#f7fee7] shrink-0" />
                  <span className="text-xs font-medium text-muted-foreground truncate">{t('pending')}</span>
                </div>
                <span className="text-xs font-bold text-foreground ml-1">{pendingPct}%</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
