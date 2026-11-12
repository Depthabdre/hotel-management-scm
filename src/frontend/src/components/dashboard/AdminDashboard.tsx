'use client';

import React from 'react';
import { KpiCard } from './KpiCard';
import { SystemLogsPieChart } from './SystemLogsPieChart';
import { SystemActivitySection } from './SystemActivitySection';
import { SystemAlertSection } from './SystemAlertSection';
import { useDashboardQuery } from '@/hooks/dashboard/useDashboard';
import { useRoomStatsQuery } from '@/hooks/rooms/useRooms';
import { useAuditLogsQuery } from '@/hooks/audit/useAuditLogs';
import { useSystemLogsSummaryQuery, useSystemLogsQuery } from '@/hooks/systemLogs/useSystemLogs';
import { AdminDashboardData } from '@/types/dashboard';
import { BedDouble, Users, Banknote, ShieldAlert } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { formatCurrency } from '@/lib/i18n/formatters';

export function AdminDashboard() {
  const t = useTranslations('Dashboard');
  const locale = useLocale();

  const { data: dashboardRes, isLoading: isDashboardLoading } = useDashboardQuery();
  const { data: roomStats, isLoading: isRoomStatsLoading } = useRoomStatsQuery();
  const { data: auditLogs, isLoading: isAuditLoading } = useAuditLogsQuery({ limit: 5 });
  const { data: logsSummaryRes, isLoading: isSummaryLoading } = useSystemLogsSummaryQuery();
  const { data: logsListRes, isLoading: isLogsLoading } = useSystemLogsQuery({ limit: 10 });

  const dashboardData = dashboardRes?.data as AdminDashboardData | undefined;
  const kpis = dashboardData?.kpis;
  const widgets = dashboardData?.widgets;

  const totalRoomsCount = roomStats?.total ?? 0;
  const totalStaffCount = kpis?.totalStaff ?? 0;
  const totalIncomeFormatted = kpis?.totalIncome !== undefined
    ? formatCurrency(kpis.totalIncome, locale)
    : formatCurrency(0, locale);

  const systemLogsSummary = logsSummaryRes?.data;
  const systemLogsList = logsListRes?.data;

  // Real 5xx Server Error count from GET /system-logs/summary contract 7.4
  const systemErrorCount = systemLogsSummary?.counts?.serverError ?? kpis?.systemErrors ?? 0;
  const healthSubtext = systemErrorCount === 0 
    ? (locale === 'am' ? 'ጥሩ ሁኔታ ላይ' : 'Healthy') 
    : `${systemErrorCount} ${locale === 'am' ? 'ስህተቶች' : 'Server Errors'}`;

  return (
    <div className="w-full space-y-6 pb-12 sm:pb-16">
      {/* Row 1: Top 4 KPI Cards */}
      <div data-tour="dashboard-kpis" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 w-full animate-in fade-in slide-in-from-top-4 duration-300">
        <KpiCard
          title={t('availableRooms')}
          value={isRoomStatsLoading ? '...' : totalRoomsCount}
          icon={BedDouble}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title={t('totalStaff')}
          value={isDashboardLoading ? '...' : totalStaffCount}
          icon={Users}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title={t('totalRevenue')}
          value={isDashboardLoading ? '...' : totalIncomeFormatted}
          icon={Banknote}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title="System Errors"
          value={isSummaryLoading && isDashboardLoading ? '...' : systemErrorCount}
          subtext={healthSubtext}
          icon={ShieldAlert}
          badgeColor="#fecaca"
        />
      </div>

      {/* Row 2: 70/30 Split (System Logs Donut Chart + System Activity Timeline Feed) */}
      <div className="flex flex-col lg:flex-row items-stretch gap-5 w-full">
        <div data-tour="dashboard-analytics" className="flex-1 min-w-0 flex flex-col">
          <SystemLogsPieChart
            logStats={systemLogsSummary || widgets?.systemLogs}
            isLoading={isSummaryLoading && isDashboardLoading}
          />
        </div>
        <div className="w-full lg:w-[320px] xl:w-[360px] shrink-0 flex flex-col">
          <SystemActivitySection logs={auditLogs?.data || []} isLoading={isAuditLoading} />
        </div>
      </div>

      {/* Row 3: Full Width System Alert Table */}
      <div data-tour="dashboard-operations" className="w-full flex flex-col">
        <SystemAlertSection
          alerts={systemLogsList || widgets?.systemAlerts}
          isLoading={isLogsLoading && isDashboardLoading}
        />
      </div>
    </div>
  );
}
