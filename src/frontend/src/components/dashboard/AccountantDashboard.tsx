'use client';

import React from 'react';
import { KpiCard } from './KpiCard';
import { QuickActionPanel } from './QuickActionPanel';
import { InvoiceSummaryPieChart } from './InvoiceSummaryPieChart';
import { useDashboardQuery } from '@/hooks/dashboard/useDashboard';
import { AccountantDashboardData } from '@/types/dashboard';
import { Banknote, Percent, FileText, Plus, Receipt } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { useTranslations, useLocale } from 'next-intl';
import { formatCurrency, formatPaymentMethod, formatTime } from '@/lib/i18n/formatters';

export function AccountantDashboard() {
  const locale = useLocale();
  const t = useTranslations('Dashboard');
  const tEnums = useTranslations('Enums');

  const { data: dashboardRes, isLoading: isDashboardLoading } = useDashboardQuery();

  const dashboardData = dashboardRes?.data as AccountantDashboardData | undefined;
  const kpis = dashboardData?.kpis;
  const widgets = dashboardData?.widgets;

  const totalRev = kpis?.totalRevenue !== undefined
    ? formatCurrency(kpis.totalRevenue, locale)
    : formatCurrency(0, locale);
  const partiallyPaidPct = kpis?.partiallyPaidPct !== undefined
    ? `${kpis.partiallyPaidPct}%`
    : '0%';
  const invoicesIssuedCount = kpis?.invoicesIssued ?? 0;
  const unbilledFoliosCount = kpis?.unbilledFolios ?? 0;

  const accountantActions = [
    { label: t('issuedInvoices'), href: '/billing', bgClass: 'bg-[#d9f99d] hover:bg-[#bef264] text-[#171717] dark:bg-[#d9f99d] dark:text-[#171717] dark:hover:bg-[#bef264]', icon: Plus },
    { label: t('unbilledFolios'), href: '/billing?filter=unbilled', bgClass: 'bg-[#ecfccb] hover:bg-[#d9f99d] text-[#171717] dark:bg-[#ecfccb]/15 dark:text-foreground dark:hover:bg-[#ecfccb]/25 dark:border dark:border-[#ecfccb]/30', icon: FileText },
  ];

  const formatPaymentTime = (dateStr?: string) => {
    if (!dateStr) return '';
    return formatTime(dateStr, locale);
  };

  const getMethodBadgeStyle = (method: string) => {
    const m = method?.toUpperCase();
    if (m === 'CASH') {
      return 'bg-[#f4fce3] text-[#171717] border border-[#d9f99d]';
    }
    if (m === 'BANK_TRANSFER') {
      return 'bg-[#ecfccb] text-[#171717] border border-[#bef264]';
    }
    return 'bg-[#fef9c3] text-[#171717] border border-[#fef08a]';
  };

  const recentPaymentsList = widgets?.recentPayments || [];
  const hasPayments = recentPaymentsList.length > 0;

  return (
    <div className="w-full space-y-6 pb-12 sm:pb-16">
      {/* Row 1: Top 4 KPI Cards matching Figma tokens (Standard Height: 176px) */}
      <div data-tour="dashboard-kpis" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 w-full animate-in fade-in slide-in-from-top-4 duration-300">
        <KpiCard
          title={t('totalRevenue')}
          value={isDashboardLoading ? '...' : totalRev}
          trend="+2.4%"
          trendType="up"
          icon={Banknote}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title={t('partiallyPaid')}
          value={isDashboardLoading ? '...' : partiallyPaidPct}
          trend="+2.4%"
          trendType="up"
          icon={Percent}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title={t('invoicesIssued')}
          value={isDashboardLoading ? '...' : invoicesIssuedCount}
          trend="-0.8%"
          trendType="down"
          icon={FileText}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title={t('unbilledFolios')}
          value={isDashboardLoading ? '...' : unbilledFoliosCount}
          trend="-0.8%"
          trendType="down"
          icon={FileText}
          badgeColor="#d9f99d"
        />
      </div>

      {/* Row 2: 70/30 Split (Invoice Summary Donut Chart + Quick Actions Panel - Standard Height: 340px) */}
      <div className="flex flex-col lg:flex-row items-stretch gap-5 w-full">
        <div data-tour="dashboard-analytics" className="flex-1 min-w-0 flex flex-col">
          <InvoiceSummaryPieChart summary={widgets?.invoiceSummary} isLoading={isDashboardLoading} className="h-[340px]" />
        </div>
        <div data-tour="dashboard-quick-actions" className="w-full lg:w-[320px] xl:w-[360px] shrink-0 flex flex-col">
          <QuickActionPanel title={t('quickActions')} actions={accountantActions} className="h-[340px]" />
        </div>
      </div>

      {/* Row 3: Full Width Recent Payments Table (Standard Height: 395px) */}
      <div data-tour="dashboard-operations" className="w-full flex flex-col">
        <Card className="bg-card rounded-[24px] border border-border/50 shadow-sm p-6 w-full flex flex-col justify-between h-[395px]">
          <CardHeader className="p-0 pb-4 flex flex-row items-center justify-between shrink-0">
            <CardTitle className="text-base font-semibold tracking-tight text-foreground">
              {t('recentPayments')}
            </CardTitle>
          </CardHeader>

          <CardContent className="p-0 flex flex-col flex-1 min-h-0 w-full justify-center">
            {isDashboardLoading ? (
              <div className="w-full h-full bg-muted animate-pulse rounded-xl" />
            ) : hasPayments ? (
              <div className="flex-1 overflow-y-auto w-full pr-1">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-border hover:bg-transparent">
                      <TableHead className="font-semibold text-xs text-foreground py-3.5">{t('guestName')}</TableHead>
                      <TableHead className="font-semibold text-xs text-foreground py-3.5">Invoice</TableHead>
                      <TableHead className="font-semibold text-xs text-foreground py-3.5">{t('amount')}</TableHead>
                      <TableHead className="font-semibold text-xs text-foreground py-3.5 text-center">{t('method')}</TableHead>
                      <TableHead className="font-semibold text-xs text-foreground py-3.5 text-right">{t('time')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentPaymentsList.map((item) => (
                      <TableRow
                        key={item.id}
                        className="border-b border-border/50 hover:bg-secondary/40 transition-colors"
                      >
                        <TableCell className="font-semibold text-sm text-foreground py-3.5">
                          {item.guest || 'Guest'}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground font-medium py-3.5">
                          {item.invoice}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground font-medium py-3.5">
                          {formatCurrency(item.amount, locale)}
                        </TableCell>
                        <TableCell className="text-center py-3.5">
                          <span
                            className={`inline-flex items-center justify-center px-3.5 py-1 rounded-full text-xs font-normal ${getMethodBadgeStyle(
                              item.method
                            )}`}
                          >
                            {formatPaymentMethod(item.method, tEnums)}
                          </span>
                        </TableCell>
                        <TableCell className="text-right text-xs text-muted-foreground font-medium py-3.5">
                          {formatPaymentTime(item.at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              /* Production Empty State when recentPayments is empty */
              <div className="flex flex-col items-center justify-center h-full text-center py-10 space-y-2">
                <div className="w-12 h-12 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center shrink-0">
                  <Receipt className="w-6 h-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-semibold text-foreground">
                  {t('noPaymentsToday')}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
