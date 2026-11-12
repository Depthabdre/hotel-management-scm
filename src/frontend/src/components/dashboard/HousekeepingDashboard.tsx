'use client';

import React from 'react';
import { KpiCard } from './KpiCard';
import { TaskSummaryPieChart } from './TaskSummaryPieChart';
import { useDashboardQuery } from '@/hooks/dashboard/useDashboard';
import { useHousekeepingTasksQuery } from '@/hooks/housekeeping/useHousekeeping';
import { Calendar, CheckCircle2, Wrench, BedDouble, Plus, AlertCircle, Paintbrush, CircleUserRound, ClipboardList } from 'lucide-react';
import { HousekeepingDashboardData } from '@/types/dashboard';
import { HouseKeepingTask } from '@/types/housekeeping';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { formatHousekeepingStatus, formatRole, formatTime } from '@/lib/i18n/formatters';

export function HousekeepingDashboard() {
  const locale = useLocale();
  const t = useTranslations('Dashboard');
  const tEnums = useTranslations('Enums');

  const { data: dashboardRes, isLoading: isDashboardLoading } = useDashboardQuery();
  const { data: tasksRes, isLoading: isTasksLoading } = useHousekeepingTasksQuery({ limit: 5 });

  const dashboardData = dashboardRes?.data as HousekeepingDashboardData | undefined;
  const kpis = dashboardData?.kpis;
  const widgets = dashboardData?.widgets;

  const pendingCount = kpis?.pending ?? 0;
  const taskCompletedCount = kpis?.taskCompleted ?? 0;
  const maintenanceIssueCount = kpis?.maintenanceIssue ?? 0;
  const roomsReadyCount = kpis?.roomsReady ?? 0;

  const formatTaskTime = (dateStr?: string) => {
    if (!dateStr) return '';
    return formatTime(dateStr, locale);
  };

  // Status Badge styles matched exactly from HousekeepingBoard.tsx
  const getTaskStatusStyle = (status?: string) => {
    const s = status?.toUpperCase();
    if (s === 'DONE' || s === 'COMPLETED') {
      return 'bg-[#bbf7d0] border-[#4ade80] text-[#171717]';
    }
    return 'bg-[#fef08a] border-[#facc15] text-[#171717]';
  };

  const recentTasksList = (tasksRes?.data as unknown as HouseKeepingTask[]) || [];
  const hasTasks = recentTasksList.length > 0;

  return (
    <div className="w-full space-y-6 pb-12 sm:pb-16">
      {/* Row 1: Top 4 KPI Cards matching Figma tokens (Standard Height: 176px) */}
      <div data-tour="dashboard-kpis" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 w-full animate-in fade-in slide-in-from-top-4 duration-300">
        <KpiCard
          title={t('pending')}
          value={isDashboardLoading ? '...' : pendingCount}
          trend="+2.4%"
          trendType="up"
          icon={Calendar}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title={t('taskCompleted')}
          value={isDashboardLoading ? '...' : taskCompletedCount}
          trend="-0.8%"
          trendType="down"
          icon={CheckCircle2}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title={t('maintenanceIssue')}
          value={isDashboardLoading ? '...' : maintenanceIssueCount}
          trend="-0.8%"
          trendType="down"
          icon={Wrench}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title={t('roomsReady')}
          value={isDashboardLoading ? '...' : roomsReadyCount}
          trend="-0.8%"
          trendType="down"
          icon={BedDouble}
          badgeColor="#d9f99d"
        />
      </div>

      {/* Row 2: 70/30 Split (Task Summary Donut Chart + Task Actions Panel - Standard Height: 340px) */}
      <div className="flex flex-col lg:flex-row items-stretch gap-5 w-full">
        <div data-tour="dashboard-analytics" className="flex-1 min-w-0 flex flex-col">
          <TaskSummaryPieChart summary={widgets?.taskSummary} isLoading={isDashboardLoading} className="h-[340px]" />
        </div>

        <div data-tour="dashboard-quick-actions" className="w-full lg:w-[320px] xl:w-[360px] shrink-0 flex flex-col">
          <Card className="bg-card rounded-[24px] border border-border/50 shadow-sm p-6 w-full flex flex-col justify-between h-[340px]">
            <CardHeader className="p-0 pb-3 shrink-0">
              <CardTitle className="text-base font-semibold tracking-tight text-foreground">
                {t('quickActions')}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 flex flex-col justify-between flex-1 min-h-0 w-full space-y-3 pt-1">
              <div className="flex flex-col space-y-2.5">
                <Button
                  asChild
                  variant="ghost"
                  className="w-full h-10 justify-center px-4 rounded-full text-xs sm:text-sm font-semibold border-0 bg-primary hover:bg-primary-hover text-primary-foreground transition-all duration-150 shrink-0"
                >
                  <Link href="/housekeeping?action=cleaning" className="flex items-center justify-center gap-2">
                    <Plus className="w-4 h-4 text-primary-foreground" />
                    <span>{t('housekeepingTask')}</span>
                  </Link>
                </Button>

                <Button
                  asChild
                  variant="ghost"
                  className="w-full h-10 justify-center px-4 rounded-full text-xs sm:text-sm font-normal border border-border/50 bg-secondary hover:bg-neutral-200/80 dark:hover:bg-secondary/80 text-foreground transition-all duration-150 shrink-0"
                >
                  <Link href="/housekeeping?action=maintenance" className="flex items-center justify-center gap-2">
                    <Plus className="w-4 h-4 text-foreground/80" />
                    <span>{t('maintenanceIssue')}</span>
                  </Link>
                </Button>
              </div>

              {/* How it works info card */}
              <div className="bg-secondary/60 border border-border rounded-2xl p-3.5 space-y-1 mt-auto">
                <div className="flex items-center gap-1.5 text-foreground">
                  <AlertCircle className="w-4 h-4 text-foreground shrink-0" />
                  <span className="font-semibold text-xs">{t('overview')}</span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-normal">
                  {t('hotelHealthSubtitle')}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Row 3: Full Width Recent Activities Table (Standard Height: 395px) */}
      <div data-tour="dashboard-operations" className="w-full flex flex-col">
        <Card className="bg-card rounded-[24px] border border-border/50 shadow-sm p-6 w-full flex flex-col justify-between h-[395px]">
          <CardHeader className="p-0 pb-4 flex flex-row items-center justify-between shrink-0">
            <CardTitle className="text-base font-semibold tracking-tight text-foreground">
              {t('recentActivity')}
            </CardTitle>
          </CardHeader>

          <CardContent className="p-0 flex flex-col flex-1 min-h-0 w-full justify-center">
            {isTasksLoading ? (
              <div className="w-full h-full bg-muted animate-pulse rounded-xl" />
            ) : hasTasks ? (
              <div className="flex-1 overflow-y-auto w-full pr-1">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-border hover:bg-transparent">
                      <TableHead className="font-medium text-xs text-muted-foreground py-3.5">{t('room')}</TableHead>
                      <TableHead className="font-medium text-xs text-muted-foreground py-3.5">{t('action')}</TableHead>
                      <TableHead className="font-medium text-xs text-muted-foreground py-3.5">{t('cleaner')}</TableHead>
                      <TableHead className="font-medium text-xs text-muted-foreground py-3.5">{t('time')}</TableHead>
                      <TableHead className="font-medium text-xs text-muted-foreground py-3.5 text-center">{t('status')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="font-normal text-foreground">
                    {recentTasksList.map((item) => (
                      <TableRow
                        key={item.id}
                        className="border-b border-border/50 hover:bg-secondary/40 transition-colors"
                      >
                        <TableCell className="font-normal text-sm text-foreground py-3.5">
                          {item.room?.number || item.roomId || '100'}
                        </TableCell>

                        <TableCell className="text-xs text-foreground font-normal py-3.5">
                          <span className="inline-flex items-center gap-1.5 capitalize">
                            {item.taskType === 'MAINTENANCE' ? (
                              <Wrench size={13} className="text-amber-500" />
                            ) : (
                              <Paintbrush size={13} className="text-blue-500" />
                            )}
                            {item.taskType === 'MAINTENANCE' ? tEnums('RoomStatus.MAINTENANCE') : tEnums('RoomStatus.DIRTY')}
                          </span>
                        </TableCell>

                        <TableCell className="text-xs text-foreground py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center shrink-0">
                              <CircleUserRound size={15} className="text-foreground" />
                            </div>
                            <div className="flex flex-col">
                              <span className="font-normal text-xs text-foreground leading-tight">
                                {item.createdBy?.firstName
                                  ? `${item.createdBy.firstName} ${item.createdBy.lastName}`
                                  : 'Staff'}
                              </span>
                              <span className="text-[10px] text-muted-foreground font-normal">
                                {formatRole(item.createdBy?.role || 'FRONT_DESK', tEnums)}
                              </span>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="text-xs text-foreground font-normal py-3.5">
                          {formatTaskTime(item.createdAt)}
                        </TableCell>

                        <TableCell className="text-center py-3.5">
                          <span
                            className={`inline-flex items-center justify-center px-4 py-1 text-xs font-semibold rounded-full border capitalize text-center ${getTaskStatusStyle(
                              item.status
                            )}`}
                          >
                            {formatHousekeepingStatus(item.status || 'PENDING', tEnums)}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              /* Production Empty State when tasks list is empty */
              <div className="flex flex-col items-center justify-center h-full text-center py-10 space-y-2">
                <div className="w-12 h-12 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center shrink-0">
                  <ClipboardList className="w-6 h-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-semibold text-foreground">
                  {t('noTasksToday')}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
