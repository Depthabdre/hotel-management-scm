'use client';

import React from 'react';
import { KpiCard } from './KpiCard';
import { QuickActionPanel } from './QuickActionPanel';
import { useDashboardQuery } from '@/hooks/dashboard/useDashboard';
import { useReservationsQuery } from '@/hooks/reservations/useReservations';
import { FrontDeskDashboardData } from '@/types/dashboard';
import { LogIn, LogOut, Calendar, BedDouble, Banknote, Plus, Eye, ArrowUpRight } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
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
import { formatReservationStatus, formatTime } from '@/lib/i18n/formatters';

export function FrontDeskDashboard() {
  const locale = useLocale();
  const t = useTranslations('Dashboard');
  const tEnums = useTranslations('Enums');

  const { data: dashboardRes, isLoading: isDashboardLoading } = useDashboardQuery();
  const { data: confirmedRes, isLoading: isConfirmedLoading } = useReservationsQuery({ status: 'CONFIRMED', limit: 5 });
  const { data: inHouseRes, isLoading: isInHouseLoading } = useReservationsQuery({ status: 'CHECKED_IN', limit: 5 });

  const dashboardData = dashboardRes?.data as FrontDeskDashboardData | undefined;
  const kpis = dashboardData?.kpis;

  const quickActions = [
    { label: t('newReservations'), href: '/reservations?action=new', bgClass: 'bg-[#d9f99d] hover:bg-[#bef264] text-[#171717] dark:bg-[#d9f99d] dark:text-[#171717] dark:hover:bg-[#bef264]', icon: Plus },
    { label: t('housekeepingTask'), href: '/housekeeping?action=new', bgClass: 'bg-[#e6f7b1] hover:bg-[#d9f99d] text-[#171717] dark:bg-[#e6f7b1]/15 dark:text-foreground dark:hover:bg-[#e6f7b1]/25 dark:border dark:border-[#e6f7b1]/30', icon: Plus },
    { label: t('viewRooms'), href: '/rooms', bgClass: 'bg-[#f4fce3] hover:bg-[#ecfccb] text-[#171717] dark:bg-[#f4fce3]/10 dark:text-foreground dark:hover:bg-[#f4fce3]/20 dark:border dark:border-[#f4fce3]/20', icon: Eye },
  ];

  const formatDisplayTime = (dateStr?: string) => {
    if (!dateStr) return '';
    return formatTime(dateStr, locale);
  };

  const arrivalsList = confirmedRes?.data || [];
  const departuresList = inHouseRes?.data || [];

  return (
    <div className="w-full space-y-6 pb-12 sm:pb-16">
      {/* Row 1: Top 5 KPI Cards bound strictly to Backend API Contract 7.1 */}
      <div data-tour="dashboard-kpis" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 w-full animate-in fade-in slide-in-from-top-4 duration-300">
        <KpiCard
          title={t('todayCheckIns')}
          value={isDashboardLoading ? '...' : (kpis?.todayCheckIns ?? 0)}
          icon={LogIn}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title={t('todayCheckOuts')}
          value={isDashboardLoading ? '...' : (kpis?.todayCheckOuts ?? 0)}
          icon={LogOut}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title={t('activeReservations')}
          value={isDashboardLoading ? '...' : (kpis?.activeReservations ?? 0)}
          icon={Calendar}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title={t('roomsAvailable')}
          value={isDashboardLoading ? '...' : (kpis?.roomsAvailable ?? 0)}
          icon={BedDouble}
          badgeColor="#d9f99d"
        />
        <KpiCard
          title={t('partiallyPaid')}
          value={isDashboardLoading ? '...' : (kpis?.partiallyPaid ?? 0)}
          icon={Banknote}
          badgeColor="#d9f99d"
        />
      </div>

      {/* Row 2: 70/30 Split (Expected Arrivals Table + Quick Actions Panel - Standard Height: 340px) */}
      <div className="flex flex-col lg:flex-row items-stretch gap-5 w-full">
        <div data-tour="dashboard-analytics" className="flex-1 min-w-0 flex flex-col">
          <Card className="bg-card rounded-[24px] border border-border/50 shadow-sm p-6 w-full flex flex-col justify-between h-[340px]">
            <CardHeader className="p-0 pb-4 flex flex-row items-center justify-between shrink-0">
              <CardTitle className="text-base font-semibold tracking-tight text-foreground">
                {t('expectedArrivals')}
              </CardTitle>
              <Link
                href="/reservations?status=CONFIRMED"
                className="text-xs font-semibold text-foreground hover:underline"
              >
                {t('viewAll')}
              </Link>
            </CardHeader>

            <CardContent className="p-0 flex flex-col flex-1 min-h-0 w-full">
              {isConfirmedLoading ? (
                <div className="w-full h-full bg-muted animate-pulse rounded-xl" />
              ) : arrivalsList.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-xs text-muted-foreground font-medium py-12">
                  {t('noArrivalsToday')}
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto w-full pr-1">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border hover:bg-transparent">
                        <TableHead className="font-medium text-xs text-muted-foreground py-3.5">{t('guestName')}</TableHead>
                        <TableHead className="font-medium text-xs text-muted-foreground py-3.5">{t('time')}</TableHead>
                        <TableHead className="font-medium text-xs text-muted-foreground py-3.5">{t('room')}</TableHead>
                        <TableHead className="font-medium text-xs text-muted-foreground py-3.5 text-center">{t('status')}</TableHead>
                        <TableHead className="font-medium text-xs text-muted-foreground py-3.5 text-right">{t('action')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="font-normal text-foreground">
                      {arrivalsList.map((item) => (
                        <TableRow
                          key={item.id}
                          className="border-b border-border/50 hover:bg-secondary/40 transition-colors"
                        >
                          <TableCell className="font-normal text-sm text-foreground py-3.5">
                            {item.guest?.fullName || 'Guest'}
                          </TableCell>
                          <TableCell className="text-xs text-foreground font-normal py-3.5">
                            {formatDisplayTime(item.checkIn)}
                          </TableCell>
                          <TableCell className="text-xs text-foreground font-normal py-3.5">
                            {item.room?.number || 'TBD'}
                          </TableCell>
                          <TableCell className="text-center py-3.5">
                            <span className="inline-flex items-center justify-center px-4 py-1 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300">
                              {formatReservationStatus(item.status || 'CONFIRMED', tEnums)}
                            </span>
                          </TableCell>
                          <TableCell className="text-right py-3.5">
                            <Link
                              href={`/checkin?id=${item.id}`}
                              className="px-3.5 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60 font-medium text-xs rounded-full inline-flex items-center justify-center gap-1.5 border border-emerald-300 dark:border-emerald-800 transition-colors"
                            >
                              <LogIn size={13} /> {t('checkInGuest')}
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div data-tour="dashboard-quick-actions" className="w-full lg:w-[320px] xl:w-[360px] shrink-0 flex flex-col">
          <QuickActionPanel title={t('quickActions')} actions={quickActions} className="h-[340px]" />
        </div>
      </div>

      {/* Row 3: Full-Width Expected Departures Table (Standard Height: 320px) */}
      <div data-tour="dashboard-operations" className="w-full flex flex-col">
        <div className="bg-card rounded-2xl border border-border/80 p-5 flex flex-col h-[320px]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-600 dark:text-purple-400">
                <LogOut size={16} />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-foreground">{t('expectedDepartures')}</h3>
                <p className="text-[11px] text-muted-foreground">{departuresList.length} {t('expectedDepartures')}</p>
              </div>
            </div>
            <Link
              href="/checkin?tab=checkout"
              className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1"
            >
              {t('viewAll')} <ArrowUpRight size={13} />
            </Link>
          </div>

          {isDashboardLoading || isInHouseLoading ? (
            <div className="w-full h-full bg-muted animate-pulse rounded-xl" />
          ) : departuresList.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-xs text-muted-foreground font-medium py-12">
              {t('noDeparturesToday')}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto w-full pr-1">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border hover:bg-transparent">
                    <TableHead className="font-medium text-xs text-muted-foreground py-3.5">{t('guestName')}</TableHead>
                    <TableHead className="font-medium text-xs text-muted-foreground py-3.5">{t('time')}</TableHead>
                    <TableHead className="font-medium text-xs text-muted-foreground py-3.5">{t('room')}</TableHead>
                    <TableHead className="font-medium text-xs text-muted-foreground py-3.5 text-center">{t('status')}</TableHead>
                    <TableHead className="font-medium text-xs text-muted-foreground py-3.5 text-right">{t('action')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="font-normal text-foreground">
                  {departuresList.map((item) => (
                    <TableRow
                      key={item.id}
                      className="border-b border-border/50 hover:bg-secondary/40 transition-colors"
                    >
                      <TableCell className="font-normal text-sm text-foreground py-3.5">
                        {item.guest?.fullName || 'Guest'}
                      </TableCell>
                      <TableCell className="text-xs text-foreground font-normal py-3.5">
                        {formatDisplayTime(item.checkOut)}
                      </TableCell>
                      <TableCell className="text-xs text-foreground font-normal py-3.5">
                        {item.room?.number || 'TBD'}
                      </TableCell>
                      <TableCell className="text-center py-3.5">
                        <span className="inline-flex items-center justify-center px-4 py-1 rounded-full text-xs font-semibold bg-purple-100 dark:bg-purple-950/70 border border-purple-300 dark:border-purple-800 text-purple-800 dark:text-purple-300">
                          {formatReservationStatus(item.status || 'CHECKED_IN', tEnums)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right py-3.5">
                        <Link
                          href={`/checkin?tab=checkout&id=${item.id}`}
                          className="px-3.5 py-1.5 bg-purple-50 text-purple-700 hover:bg-purple-100 dark:bg-purple-950/50 dark:text-purple-300 dark:hover:bg-purple-900/60 font-medium text-xs rounded-full inline-flex items-center justify-center gap-1.5 border border-purple-300 dark:border-purple-800 transition-colors"
                        >
                          <LogOut size={13} /> {t('quickCheckOut')}
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
