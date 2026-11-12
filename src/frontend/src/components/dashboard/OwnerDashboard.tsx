'use client';

import React from 'react';
import { KpiCard } from './KpiCard';
import { QuickActionPanel, QuickActionItem } from './QuickActionPanel';
import { RevenuePerformanceChart } from './RevenuePerformanceChart';
import { HotelHealthSection } from './HotelHealthSection';
import { SystemActivitySection } from './SystemActivitySection';
import { OccupancyPieChart } from './OccupancyPieChart';
import { useDashboardQuery } from '@/hooks/dashboard/useDashboard';
import { useReportRevenueQuery } from '@/hooks/reports/useReports';
import { useRoomStatsQuery } from '@/hooks/rooms/useRooms';
import { useAuditLogsQuery } from '@/hooks/audit/useAuditLogs';
import { ManagerDashboardData } from '@/types/dashboard';
import { Banknote, Users, Calendar } from 'lucide-react';
import { format, startOfMonth, subMonths } from 'date-fns';

import { useTranslations, useLocale } from 'next-intl';
import { formatCurrency } from '@/lib/i18n/formatters';

export interface OwnerDashboardProps {
  quickActions?: QuickActionItem[];
}

export function OwnerDashboard({ quickActions }: OwnerDashboardProps) {
  const t = useTranslations('Dashboard');
  const locale = useLocale();
  const today = new Date();
  const twelveMonthsAgo = subMonths(today, 11);

  const revenueParams = {
    from: format(startOfMonth(twelveMonthsAgo), 'yyyy-MM-dd'),
    to: format(today, 'yyyy-MM-dd'),
    granularity: 'month' as const,
  };

  const { data: dashboardRes, isLoading: isDashboardLoading } = useDashboardQuery();
  const { data: revenueData, isLoading: isRevenueLoading } = useReportRevenueQuery(revenueParams);
  const { data: roomStats, isLoading: isRoomStatsLoading } = useRoomStatsQuery();
  const { data: auditLogs, isLoading: isAuditLoading } = useAuditLogsQuery({ limit: 5 });

  const dashboardData = dashboardRes?.data as ManagerDashboardData | undefined;
  const kpis = dashboardData?.kpis;
  const widgets = dashboardData?.widgets;

  // Format KPI metrics dynamically from GET /api/v1/dashboard payload
  const totalRev = kpis?.totalRevenue !== undefined
    ? formatCurrency(kpis.totalRevenue, locale)
    : formatCurrency(0, locale);
  const occRate = kpis?.occupancyRate !== undefined
    ? `${kpis.occupancyRate}%`
    : '0%';
  const totalBookings = kpis?.totalBookings ?? 0;
  const totalStaffCount = kpis?.totalStaff ?? 0;

  return (
    <div className="w-full space-y-6 pb-12 sm:pb-16">
      {/* Top 4 KPI Cards Row */}
      <div data-tour="dashboard-kpis" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 w-full animate-in fade-in slide-in-from-top-4 duration-300">
        <KpiCard
          title={t('totalRevenue')}
          value={isDashboardLoading ? '...' : totalRev}
          icon={Banknote}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title={t('occupancyRate')}
          value={isDashboardLoading ? '...' : occRate}
          icon={Users}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title={t('totalBookings')}
          value={isDashboardLoading ? '...' : totalBookings}
          icon={Calendar}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title={t('totalStaff')}
          value={isDashboardLoading ? '...' : totalStaffCount}
          icon={Users}
          badgeColor="#d9f99d"
        />
      </div>

      {/* Main Analytics + Quick Actions Row (Equal heights: 340px) */}
      <div className="flex flex-col lg:flex-row items-stretch gap-5 w-full">
        <div data-tour="dashboard-analytics" className="flex-1 min-w-0 flex flex-col">
          <RevenuePerformanceChart
            title={t('revenuePerformance')}
            subtitle={t('revenuePerformanceSubtitle')}
            data={revenueData?.data?.map((d) => ({ date: d.date, revenue: Number(d.revenue) }))}
            isLoading={isRevenueLoading}
            granularity="month"
          />
        </div>
        <div data-tour="dashboard-quick-actions" className="w-full lg:w-[320px] xl:w-[360px] shrink-0 flex flex-col">
          <QuickActionPanel title={t('quickActions')} actions={quickActions} className="h-[340px]" />
        </div>
      </div>

      {/* Operations 3-Column Row (Equal heights: 395px) */}
      <div data-tour="dashboard-operations" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 w-full items-stretch">
        <div className="flex flex-col">
          <HotelHealthSection
            healthData={widgets?.hotelHealth}
            stats={roomStats}
            isLoading={isDashboardLoading || isRoomStatsLoading}
            className="h-[395px]"
          />
        </div>
        <div className="flex flex-col">
          <SystemActivitySection logs={auditLogs?.data || []} isLoading={isAuditLoading} className="h-[395px]" />
        </div>
        <div className="flex flex-col">
          <OccupancyPieChart
            overviewData={widgets?.occupancyOverview}
            stats={roomStats}
            isLoading={isDashboardLoading || isRoomStatsLoading}
          />
        </div>
      </div>
    </div>
  );
}
