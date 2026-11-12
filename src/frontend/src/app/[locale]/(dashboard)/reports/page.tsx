// frontend/src/app/[locale]/(dashboard)/reports/page.tsx
'use client';

import React, { useState } from 'react';
import {
  format,
  subDays,
  addDays,
  startOfWeek,
  endOfWeek,
  subWeeks,
  startOfYear,
  differenceInDays,
  eachMonthOfInterval,
} from 'date-fns';
import type { DateRange } from 'react-day-picker';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  BedDouble,
  Banknote,
  Users,
  ChevronDown,
  Calendar as CalendarIcon,
  Download,
  FileText,
  Loader2,
  AlertCircle,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { FilterCalendar as Calendar } from '@/components/ui/filter-calendar';
import { Card } from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { KpiCard } from '@/components/dashboard/KpiCard';
import { RevenuePerformanceChart } from '@/components/dashboard/RevenuePerformanceChart';
import { InvoiceSummaryPieChart } from '@/components/dashboard/InvoiceSummaryPieChart';
import { HotelHealthSection } from '@/components/dashboard/HotelHealthSection';

// Dedicated Report Components
import { ReservationsBySourceCard } from '@/components/reports/ReservationsBySourceCard';
import { StaffStatusGaugeCard } from '@/components/reports/StaffStatusGaugeCard';
import { HousekeepingCompletionCard } from '@/components/reports/HousekeepingCompletionCard';
import { RoomStatusDonutCard } from '@/components/reports/RoomStatusDonutCard';
import { RevenueByServiceChart } from '@/components/reports/RevenueByServiceChart';
import { RevParVsAdrChart } from '@/components/reports/RevParVsAdrChart';
import { GuestSatisfactionCard } from '@/components/reports/GuestSatisfactionCard';

import {
  useReportSummaryQuery,
  useReportOccupancyQuery,
  useReportRevenueQuery,
  useReportStaffPerformanceQuery,
  useReportInvoiceSummaryQuery,
  useReportReservationsBySourceQuery,
  useReportStaffStatusQuery,
  useReportHousekeepingCompletionQuery,
  useReportRoomStatusDistributionQuery,
  useReportRevenueByServiceQuery,
  useReportRevParVsAdrQuery,
  useReportGuestSatisfactionQuery,
  useDownloadReportPdf,
} from '@/hooks/reports/useReports';
import { useRoomStatsQuery } from '@/hooks/rooms/useRooms';
import { useDashboardQuery } from '@/hooks/dashboard/useDashboard';
import { useToastStore } from '@/store/toast.store';
import { ReportPdfSection } from '@/types/reports';
import { ManagerDashboardData } from '@/types/dashboard';
import { reportDateRangeSchema, reportPdfExportSchema } from '@/lib/validations/reports';
import { usePageTour } from '@/components/guidance/useGuidanceStore';
import { useLocale, useTranslations } from 'next-intl';
import { formatCurrency, formatCurrencyUnit, formatDate } from '@/lib/i18n/formatters';
import { toEthiopianDate } from '@/lib/i18n/ethiopianDate';

const occupancyChartConfig = {
  occupancyRate: {
    label: 'Occupancy Rate (%)',
    color: '#84cc16',
  },
} satisfies ChartConfig;

export default function ReportsPage() {
  const locale = useLocale();
  const t = useTranslations('Reports');
  const tCommon = useTranslations('Common');

  // Automatically triggers first-encounter step-by-step guidance for Reports
  usePageTour('REPORTS');

  const addToast = useToastStore((s) => s.addToast);
  const today = new Date();
  const currentWeekStart = startOfWeek(today, { weekStartsOn: 1 });
  const currentWeekEnd = endOfWeek(today, { weekStartsOn: 1 });

  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: currentWeekStart,
    to: currentWeekEnd,
  });
  const [localStartDate, setLocalStartDate] = useState<Date | undefined>(currentWeekStart);
  const [localEndDate, setLocalEndDate] = useState<Date | undefined>(currentWeekEnd);
  const [isDateOpen, setIsDateOpen] = useState(false);
  const [granularity, setGranularity] = useState<'day' | 'week' | 'month'>('day');

  // Inline Validation Error States
  const [dateInlineError, setDateInlineError] = useState<string | null>(null);
  const [pdfInlineError, setPdfInlineError] = useState<string | null>(null);

  // PDF Export Modal State
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [pdfSections, setPdfSections] = useState<ReportPdfSection[]>(['kpis', 'invoices', 'staff', 'trend']);
  const [pdfBy, setPdfBy] = useState<'day' | 'week' | 'month'>('month');

  const downloadPdfMutation = useDownloadReportPdf();

  const formattedFrom = dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd') : '';
  const formattedTo = dateRange?.to ? format(dateRange.to, 'yyyy-MM-dd') : '';

  const queryParams = { from: formattedFrom, to: formattedTo, by: granularity, granularity };
  const isEnabled = Boolean(formattedFrom && formattedTo);

  // Existing Queries
  const { data: summaryRes, isLoading: isSummaryLoading } = useReportSummaryQuery(queryParams, isEnabled);
  const { data: occupancyRes, isLoading: isOccupancyLoading } = useReportOccupancyQuery(queryParams, isEnabled);
  const { data: revenueRes, isLoading: isRevenueLoading } = useReportRevenueQuery(queryParams, isEnabled);
  const { data: staffRes, isLoading: isStaffLoading } = useReportStaffPerformanceQuery(queryParams, isEnabled);
  const { data: invoiceSummaryRes, isLoading: isInvoiceSummaryLoading } = useReportInvoiceSummaryQuery(queryParams, isEnabled);
  const { data: roomStats, isLoading: isRoomStatsLoading } = useRoomStatsQuery();
  const { data: dashboardRes, isLoading: isDashboardLoading } = useDashboardQuery();

  // Extension Queries
  const { data: reservationsSourceRes, isLoading: isReservationsSourceLoading } = useReportReservationsBySourceQuery(queryParams, isEnabled);
  const { data: staffStatusRes, isLoading: isStaffStatusLoading } = useReportStaffStatusQuery(isEnabled);
  const { data: hkCompletionRes, isLoading: isHkLoading } = useReportHousekeepingCompletionQuery(queryParams, isEnabled);
  const { data: roomStatusRes, isLoading: isRoomStatusLoading } = useReportRoomStatusDistributionQuery(isEnabled);
  const { data: revenueByServiceRes, isLoading: isRevenueByServiceLoading } = useReportRevenueByServiceQuery(queryParams, isEnabled);
  const { data: revParVsAdrRes, isLoading: isRevParVsAdrLoading } = useReportRevParVsAdrQuery(queryParams, isEnabled);
  const { data: guestSatisfactionRes, isLoading: isGuestSatisfactionLoading } = useReportGuestSatisfactionQuery(queryParams, isEnabled);

  const summary = summaryRes?.data;
  const deltas = summary?.deltas;
  const rawOccupancy = occupancyRes?.data || [];
  const rawRevenue = revenueRes?.data || [];
  const staffData = staffRes?.data;
  const invoiceSummary = invoiceSummaryRes?.data;
  const dashboardData = dashboardRes?.data as ManagerDashboardData | undefined;
  const widgets = dashboardData?.widgets;

  const rawRevenueByService = revenueByServiceRes?.data;
  const rawRevParVsAdr = revParVsAdrRes?.data || [];

  // Pad data to ensure full 7-day grid rendering for 'day' granularity on short ranges
  let finalOccupancyData = [...rawOccupancy];
  let finalRevenueData = [...rawRevenue];
  let finalRevenueByServicePoints = [...(rawRevenueByService?.data || [])];
  let finalRevParVsAdrPoints = [...rawRevParVsAdr];

  if (granularity === 'day' && dateRange?.from && dateRange?.to) {
    const daysDiff = differenceInDays(dateRange.to, dateRange.from);
    if (daysDiff <= 7) {
      finalOccupancyData = [];
      finalRevenueData = [];
      finalRevenueByServicePoints = [];
      finalRevParVsAdrPoints = [];

      for (let i = 0; i <= daysDiff; i++) {
        const currentDate = addDays(dateRange.from, i);
        const formattedDate = format(currentDate, 'yyyy-MM-dd');

        const occItem = rawOccupancy.find((d) => d.date === formattedDate || d.date?.startsWith(formattedDate));
        finalOccupancyData.push(
          occItem || { date: formattedDate, occupancyRate: 0, occupied: 0, available: 0 }
        );

        const revItem = rawRevenue.find((d) => d.date === formattedDate || d.date?.startsWith(formattedDate));
        finalRevenueData.push(
          revItem || { date: formattedDate, revenue: '0' }
        );

        const revServiceItem = (rawRevenueByService?.data || []).find((d) => d.date === formattedDate || d.date?.startsWith(formattedDate));
        finalRevenueByServicePoints.push(
          revServiceItem || {
            date: formattedDate,
            label: formattedDate,
            roomAccommodation: 0,
            foodAndBeverage: 0,
            laundryService: 0,
            spaAndWellness: 0,
            others: 0,
            total: 0,
          }
        );

        const revParItem = rawRevParVsAdr.find((d) => d.date === formattedDate || d.date?.startsWith(formattedDate));
        finalRevParVsAdrPoints.push(
          revParItem || {
            date: formattedDate,
            label: formattedDate,
            adr: 0,
            revPar: 0,
          }
        );
      }
    }
  } else if (granularity === 'month' && dateRange?.from && dateRange?.to) {
    const months = eachMonthOfInterval({ start: dateRange.from, end: dateRange.to });
    finalOccupancyData = [];
    finalRevenueData = [];
    finalRevenueByServicePoints = [];
    finalRevParVsAdrPoints = [];

    for (const m of months) {
      const monthPrefix = format(m, 'yyyy-MM');
      const formattedDate = format(m, 'yyyy-MM-01');

      const occItem = rawOccupancy.find((d) => d.date?.startsWith(monthPrefix));
      finalOccupancyData.push(
        occItem ? { ...occItem, date: formattedDate } : { date: formattedDate, occupancyRate: 0, occupied: 0, available: 0 }
      );

      const revItem = rawRevenue.find((d) => d.date?.startsWith(monthPrefix));
      finalRevenueData.push(
        revItem ? { ...revItem, date: formattedDate } : { date: formattedDate, revenue: '0' }
      );

      const revServiceItem = (rawRevenueByService?.data || []).find((d) => d.date?.startsWith(monthPrefix));
      finalRevenueByServicePoints.push(
        revServiceItem ? { ...revServiceItem, date: formattedDate } : { date: formattedDate, label: formattedDate, total: 0 }
      );

      const revParItem = rawRevParVsAdr.find((d) => d.date?.startsWith(monthPrefix));
      finalRevParVsAdrPoints.push(
        revParItem ? { ...revParItem, date: formattedDate } : { date: formattedDate, label: formattedDate, adr: 0, revPar: 0 }
      );
    }
  }

  // Format data for Occupancy chart display
  const occupancyChartData = finalOccupancyData.map((item) => ({
    date: item.date,
    occupancyRate: Math.round((item.occupancyRate || 0) * 100),
    occupied: item.occupied,
    available: item.available,
  }));

  // Format data for Revenue chart display
  const revenueChartData = finalRevenueData.map((item) => ({
    date: item.date,
    revenue: Number(item.revenue) || 0,
  }));

  const revenueByServiceProcessedData = rawRevenueByService
    ? {
        services: rawRevenueByService.services,
        data: finalRevenueByServicePoints,
      }
    : undefined;

  const getAutoGranularity = (from: Date, to: Date): 'day' | 'week' | 'month' => {
    const diffDays = differenceInDays(to, from);
    if (diffDays <= 7) return 'day';
    if (diffDays <= 90) return 'week';
    return 'month';
  };

  const handleApplyDate = () => {
    if (!localStartDate || !localEndDate) {
      setDateInlineError(t('validation.bothDatesRequired'));
      return;
    }

    const validation = reportDateRangeSchema.safeParse({ from: localStartDate, to: localEndDate });
    if (!validation.success) {
      const errorMsg = validation.error.errors[0]?.message || t('validation.invalidDateRange');
      setDateInlineError(errorMsg);
      return;
    }

    const newGranularity = getAutoGranularity(localStartDate, localEndDate);
    setGranularity(newGranularity);

    setDateInlineError(null);
    setDateRange({ from: localStartDate, to: localEndDate });
    setIsDateOpen(false);
  };

  const handlePreset = (preset: '7D' | '30D' | '90D' | 'YTD') => {
    let from: Date;
    let to: Date = today;
    let newGranularity: 'day' | 'week' | 'month';

    if (preset === '7D') {
      from = subDays(today, 6);
      newGranularity = 'day';
    } else if (preset === '30D') {
      from = subDays(today, 29);
      newGranularity = 'week';
    } else if (preset === '90D') {
      from = subDays(today, 89);
      newGranularity = 'week';
    } else {
      from = startOfYear(today);
      to = today;
      newGranularity = 'month';
    }

    setLocalStartDate(from);
    setLocalEndDate(to);
    setDateRange({ from, to });
    setGranularity(newGranularity);
    setDateInlineError(null);
    setIsDateOpen(false);
  };

  const handleGranularityChange = (mode: 'day' | 'week' | 'month') => {
    setGranularity(mode);
    let from: Date;
    let to: Date;
    if (mode === 'day') {
      from = startOfWeek(today, { weekStartsOn: 1 });
      to = endOfWeek(today, { weekStartsOn: 1 });
    } else if (mode === 'week') {
      from = subWeeks(today, 8);
      to = today;
    } else {
      from = startOfYear(today);
      to = today;
    }
    setDateRange({ from, to });
    setLocalStartDate(from);
    setLocalEndDate(to);
  };

  const handleResetDate = () => {
    setLocalStartDate(currentWeekStart);
    setLocalEndDate(currentWeekEnd);
    setDateRange({ from: currentWeekStart, to: currentWeekEnd });
    setGranularity('day');
    setDateInlineError(null);
    setIsDateOpen(false);
  };

  const handleToggleSection = (section: ReportPdfSection) => {
    setPdfInlineError(null);
    setPdfSections((prev) =>
      prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section]
    );
  };

  const handleDownloadPdf = async () => {
    if (!formattedFrom || !formattedTo) {
      setPdfInlineError(t('validation.selectDateFirst'));
      return;
    }

    const validation = reportPdfExportSchema.safeParse({ sections: pdfSections, by: pdfBy });
    if (!validation.success) {
      const errorMsg = validation.error.errors[0]?.message || t('validation.invalidExportOptions');
      setPdfInlineError(errorMsg);
      return;
    }

    setPdfInlineError(null);
    try {
      await downloadPdfMutation.mutateAsync({
        from: formattedFrom,
        to: formattedTo,
        sections: pdfSections,
        by: pdfBy,
      });
      addToast(t('validation.pdfSuccess'), 'success');
      setIsPdfModalOpen(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : t('validation.pdfError');
      addToast(message, 'error');
    }
  };

  const formatFullMoney = (val?: string | number) => {
    return formatCurrency(val ?? 0, locale);
  };

  const formatCompactMoney = (val?: string | number) => {
    const num = Number(val) || 0;
    const unit = formatCurrencyUnit(locale);
    if (num >= 1_000_000_000) {
      return `${(num / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B ${unit}`;
    }
    if (num >= 1_000_000) {
      return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M ${unit}`;
    }
    if (num >= 1_000) {
      return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K ${unit}`;
    }
    return formatFullMoney(num);
  };

  const formatDelta = (val?: number | null) => {
    if (val === undefined || val === null) return undefined;
    const sign = val > 0 ? '+' : '';
    return `${sign}${val.toFixed(1)}%`;
  };

  const getTrendType = (val?: number | null): 'up' | 'down' | 'neutral' => {
    if (val === undefined || val === null || val === 0) return 'neutral';
    return val > 0 ? 'up' : 'down';
  };

  const renderOccupancyXAxisTick = (props: { x?: number; y?: number; payload?: { value?: string | number; index?: number } }) => {
    const { x = 0, y = 0, payload } = props || {};
    if (!payload || payload.value === undefined) return <g />;

    let text = String(payload.value);
    let isMuted = false;

    try {
      const d = new Date(payload.value);
      if (!isNaN(d.getTime())) {
        if (granularity === 'day') {
          let daysDiff = 1;
          if (dateRange?.from && dateRange?.to) {
            daysDiff = Math.abs(dateRange.to.getTime() - dateRange.from.getTime()) / (1000 * 3600 * 24);
          }
          if (daysDiff <= 7) {
            const eth = locale === 'am' ? toEthiopianDate(d) : null;
            if (eth) {
              text = eth.dayName;
            } else {
              text = format(d, 'EEE'); // Mon, Tue, Wed, Thu, Fri, Sat, Sun
            }
          } else if (daysDiff <= 14) {
            const eth = locale === 'am' ? toEthiopianDate(d) : null;
            if (eth) {
              text = `${eth.dayName} ${eth.day}`;
            } else {
              text = format(d, 'EEE dd');
            }
          } else {
            const eth = locale === 'am' ? toEthiopianDate(d) : null;
            if (eth) {
              text = `${eth.monthName} ${eth.day}`;
            } else {
              text = format(d, 'MMM dd');
            }
            isMuted = true;
          }
        } else if (granularity === 'week') {
          const eth = locale === 'am' ? toEthiopianDate(d) : null;
          if (eth) {
            text = `${eth.monthName} ${eth.day}`;
          } else {
            text = format(d, 'MMM dd');
          }
        } else if (granularity === 'month') {
          if (payload.index !== undefined && payload.index % 2 === 1) {
            return <g />;
          }
          const eth = locale === 'am' ? toEthiopianDate(d) : null;
          if (eth) {
            text = eth.monthName;
          } else {
            text = format(d, 'MMM');
          }
        }
      }
    } catch {
      text = String(payload.value);
    }

    return (
      <g transform={`translate(${x},${y})`}>
        <text
          x={0}
          y={0}
          dy={12}
          textAnchor="middle"
          fontSize={11}
          fontFamily="Poppins"
          fill="var(--muted-foreground)"
          fontWeight={isMuted ? 400 : 500}
        >
          {text}
        </text>
      </g>
    );
  };

  return (
    <div className="flex flex-col gap-6 w-full pb-10 lg:pb-12 animate-in fade-in duration-200 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] font-poppins">
      {/* 1. Header Section (100% INTACT) */}
      <div data-tour="reports-header" className="flex flex-col sm:flex-row sm:items-center justify-end gap-4 shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          {/* Export PDF Button */}
          <Button
            onClick={() => {
              setPdfInlineError(null);
              setIsPdfModalOpen(true);
            }}
            className="!h-[42px] bg-primary hover:bg-primary-hover border-transparent rounded-full text-small-text font-semibold text-primary-foreground px-5 cursor-pointer flex items-center gap-2 shadow-2xs transition-all duration-150 active:scale-[0.97] font-poppins"
          >
            <Download size={16} strokeWidth={2.5} className="text-primary-foreground shrink-0" />
            <span>{t('exportPdf')}</span>
          </Button>

          {/* Granularity Switcher Pill (Daily / Weekly / Monthly) */}
          <div className="flex items-center bg-card border border-border rounded-full p-1.5 px-2 gap-1.5 h-[42px] shadow-xs">
            <button
              onClick={() => handleGranularityChange('day')}
              className={`px-4 py-1.5 text-xs sm:text-sm font-medium font-poppins rounded-full cursor-pointer transition-all ${
                granularity === 'day'
                  ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t('daily')}
            </button>
            <button
              onClick={() => handleGranularityChange('week')}
              className={`px-4 py-1.5 text-xs sm:text-sm font-medium font-poppins rounded-full cursor-pointer transition-all ${
                granularity === 'week'
                  ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t('weekly')}
            </button>
            <button
              onClick={() => handleGranularityChange('month')}
              className={`px-4 py-1.5 text-xs sm:text-sm font-medium font-poppins rounded-full cursor-pointer transition-all ${
                granularity === 'month'
                  ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t('monthly')}
            </button>
          </div>

          {/* Date Filter Popover */}
          <Popover
            open={isDateOpen}
            onOpenChange={(open) => {
              setIsDateOpen(open);
              if (open) {
                setLocalStartDate(dateRange?.from);
                setLocalEndDate(dateRange?.to);
                setDateInlineError(null);
              }
            }}
          >
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="!h-[42px] w-full sm:w-[200px] bg-card border-border rounded-full text-small-text font-normal text-muted-foreground justify-between px-4 cursor-pointer hover:bg-accent font-poppins"
              >
                <div className="flex items-center gap-2 truncate">
                  <CalendarIcon size={16} className="text-foreground shrink-0" />
                  <span className="truncate">
                    {dateRange?.from ? (
                      dateRange.to ? (
                        <>{formatDate(dateRange.from, locale)} - {formatDate(dateRange.to, locale)}</>
                      ) : (
                        <>{formatDate(dateRange.from, locale)}</>
                      )
                    ) : (
                      t('filterByDate')
                    )}
                  </span>
                </div>
                <ChevronDown size={14} className="text-muted-foreground shrink-0" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              side="bottom"
              align="end"
              collisionPadding={16}
              className="w-auto max-w-[calc(100vw-32px)] overflow-y-auto overflow-x-auto bg-card border-border rounded-[var(--radius-large)] z-[10000] p-4 shadow-xl font-poppins"
              style={{
                maxHeight: 'min(460px, var(--radix-popover-content-available-height, 80vh))',
              }}
            >
              <div className="flex flex-col gap-3 font-poppins">
                {/* Quick Presets */}
                <div className="flex items-center gap-2 mb-2 pb-3 border-b border-border/40 overflow-x-auto [&::-webkit-scrollbar]:hidden">
                  <Button variant="outline" size="sm" onClick={() => handlePreset('7D')} className="rounded-full text-xs h-7 px-3 cursor-pointer hover:bg-accent hover:text-accent-foreground font-poppins">{t('presets.last7Days')}</Button>
                  <Button variant="outline" size="sm" onClick={() => handlePreset('30D')} className="rounded-full text-xs h-7 px-3 cursor-pointer hover:bg-accent hover:text-accent-foreground font-poppins">{t('presets.last30Days')}</Button>
                  <Button variant="outline" size="sm" onClick={() => handlePreset('90D')} className="rounded-full text-xs h-7 px-3 cursor-pointer hover:bg-accent hover:text-accent-foreground font-poppins">{t('presets.last90Days')}</Button>
                  <Button variant="outline" size="sm" onClick={() => handlePreset('YTD')} className="rounded-full text-xs h-7 px-3 cursor-pointer hover:bg-accent hover:text-accent-foreground font-poppins">{t('presets.yearToDate')}</Button>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex-1 flex flex-col gap-0.5">
                    <span className="text-[10px] font-normal text-foreground leading-none">
                      {t('startDate')} <span className="text-destructive">*</span>
                    </span>
                    <div className="flex items-center gap-1.5 h-8 px-3 bg-card border border-border rounded-full">
                      <CalendarIcon size={16} className="text-foreground shrink-0" />
                      <span className="text-xs text-muted-foreground font-normal">
                        {localStartDate ? formatDate(localStartDate, locale) : t('from')}
                      </span>
                    </div>
                  </div>
                  <div className="w-[20px] shrink-0 flex items-center justify-center pt-3">
                    <div className="w-full h-px bg-border" />
                  </div>
                  <div className="flex-1 flex flex-col gap-0.5">
                    <span className="text-[10px] font-normal text-foreground leading-none">
                      {t('endDate')} <span className="text-destructive">*</span>
                    </span>
                    <div className="flex items-center gap-1.5 h-8 px-3 bg-card border border-border rounded-full">
                      <CalendarIcon size={16} className="text-foreground shrink-0" />
                      <span className="text-xs text-muted-foreground font-normal">
                        {localEndDate ? formatDate(localEndDate, locale) : t('to')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Calendar
                    className="!p-1"
                    mode="single"
                    selected={localStartDate}
                    disabled={{ after: today }}
                    onSelect={(d) => {
                      setLocalStartDate(d);
                      setDateInlineError(null);
                    }}
                  />
                  <Calendar
                    className="!p-1"
                    mode="single"
                    selected={localEndDate}
                    disabled={{ after: today }}
                    onSelect={(d) => {
                      setLocalEndDate(d);
                      setDateInlineError(null);
                    }}
                  />
                </div>

                {/* Inline Validation Error Banner */}
                {dateInlineError && (
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-medium animate-in fade-in duration-150">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{dateInlineError}</span>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-3 mt-1 border-t border-border/40 font-poppins">
                  <Button variant="ghost" size="sm" onClick={handleResetDate} className="rounded-full font-poppins">
                    {t('reset')}
                  </Button>
                  <Button size="sm" onClick={handleApplyDate} className="rounded-full bg-primary text-primary-foreground font-medium font-poppins">
                    {t('applyFilter')}
                  </Button>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* 2. Top 4 Standard Dashboard KPI Cards Row (100% INTACT) */}
      <div data-tour="reports-kpis" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 w-full animate-in fade-in slide-in-from-top-4 duration-300">
        <KpiCard
          title={t('kpis.occupancyRate')}
          value={isSummaryLoading ? '...' : `${((summary?.occupancyRate || 0) * 100).toFixed(0)}%`}
          subtext={isSummaryLoading ? '' : t('kpis.roomsSold', { sold: summary?.roomNightsSold || 0, available: summary?.roomNightsAvailable || 0 })}
          trend={formatDelta(deltas?.occupancyRate)}
          trendType={getTrendType(deltas?.occupancyRate)}
          icon={Users}
          badgeColor="#d9f99d"
        />

        <KpiCard
          title={t('kpis.adr')}
          value={isSummaryLoading ? '...' : formatCompactMoney(summary?.adr)}
          fullValue={formatFullMoney(summary?.adr)}
          trend={formatDelta(deltas?.adr)}
          trendType={getTrendType(deltas?.adr)}
          icon={Banknote}
          badgeColor="#d9f99d"
        />

        <KpiCard
          title={t('kpis.revPar')}
          value={isSummaryLoading ? '...' : formatCompactMoney(summary?.revPar)}
          fullValue={formatFullMoney(summary?.revPar)}
          trend={formatDelta(deltas?.revPar)}
          trendType={getTrendType(deltas?.revPar)}
          icon={Banknote}
          badgeColor="#d9f99d"
        />

        <KpiCard
          title={t('kpis.totalRevenue')}
          value={isSummaryLoading ? '...' : formatCompactMoney(summary?.totalRevenue)}
          fullValue={formatFullMoney(summary?.totalRevenue)}
          trend={formatDelta(deltas?.totalRevenue)}
          trendType={getTrendType(deltas?.totalRevenue)}
          icon={Banknote}
          badgeColor="#d9f99d"
        />
      </div>

      {/* 3. Analytics Charts Section (Occupancy Area + Revenue Bar - 100% INTACT) */}
      <div data-tour="reports-charts" className="grid grid-cols-1 lg:grid-cols-2 gap-5 w-full items-stretch">
        {/* Chart 1: Occupancy Trends */}
        <Card className="bg-card rounded-[24px] border border-border/50 shadow-sm p-6 w-full flex flex-col justify-between h-[340px]">
          <div className="flex flex-col shrink-0 space-y-1 pb-2">
            <h3 className="text-base font-semibold tracking-tight text-foreground font-poppins">
              {t('occupancyChart.title')}
            </h3>
            <p className="text-sm font-normal text-muted-foreground font-poppins">
              {t('occupancyChart.description', {
                granularity: granularity === 'day' ? t('daily') : granularity === 'week' ? t('weekly') : t('monthly')
              })}
            </p>
          </div>

          <div className="w-full h-[240px] my-auto flex flex-col justify-center">
            {isOccupancyLoading ? (
              <div className="w-full h-full bg-muted animate-pulse rounded-xl" />
            ) : occupancyChartData.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-6 space-y-2 font-poppins">
                <BedDouble className="w-8 h-8 text-muted-foreground" />
                <p className="text-sm font-semibold text-foreground">
                  {t('occupancyChart.noData')}
                </p>
                <p className="text-xs text-muted-foreground max-w-[220px]">
                  {t('occupancyChart.noDataDesc')}
                </p>
              </div>
            ) : (
              <ChartContainer config={occupancyChartConfig} className="h-full w-full">
                <AreaChart data={occupancyChartData} margin={{ top: 15, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="occupancyLimeGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d9f99d" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#d9f99d" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="0" vertical={false} stroke="var(--border)" opacity={0.6} />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    padding={{ left: 16, right: 16 }}
                    interval={granularity === 'month' || (granularity === 'day' && occupancyChartData.length <= 14) ? 0 : 'preserveEnd'}
                    minTickGap={10}
                    tick={renderOccupancyXAxisTick}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: 'var(--muted-foreground)', fontFamily: 'Poppins' }}
                    domain={[0, 100]}
                    tickFormatter={(val) => `${val}%`}
                  />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        indicator="dot"
                        labelFormatter={(val) => {
                          try {
                            const d = new Date(val);
                            if (isNaN(d.getTime())) return val;
                            if (granularity === 'month') return formatDate(d, locale, { format: 'monthYear' });
                            return formatDate(d, locale, { format: 'full' });
                          } catch {
                            return val;
                          }
                        }}
                        formatter={(val, name, item) => [
                          t('occupancyChart.tooltipInfo', {
                            rate: val as number,
                            occupied: item?.payload?.occupied || 0,
                            available: item?.payload?.available || 0,
                          }),
                          t('occupancyChart.rateLabel'),
                        ]}
                      />
                    }
                  />
                  <Area
                    dataKey="occupancyRate"
                    type="monotone"
                    fill="url(#occupancyLimeGradient)"
                    stroke="#84cc16"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ChartContainer>
            )}
          </div>
        </Card>

        {/* Chart 2: Revenue Performance */}
        <div className="flex flex-col">
          <RevenuePerformanceChart
            title={t('revenueChart.title', {
              granularity: granularity === 'day' ? t('daily') : granularity === 'week' ? t('weekly') : t('monthly')
            })}
            subtitle={t('revenueChart.subtitle')}
            data={revenueChartData}
            isLoading={isRevenueLoading}
            granularity={granularity}
            className="h-[340px]"
          />
        </div>
      </div>

      {/* 3. OPERATIONAL BREAKDOWN (3 BENTO CARDS - EQUAL 3-COL GRID)              */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 w-full items-stretch animate-in fade-in duration-300">
        <ReservationsBySourceCard
          data={reservationsSourceRes?.data}
          isLoading={isReservationsSourceLoading}
          onExport={() => setIsPdfModalOpen(true)}
          className="h-full"
        />

        <StaffStatusGaugeCard
          data={staffStatusRes?.data}
          isLoading={isStaffStatusLoading}
          onExport={() => setIsPdfModalOpen(true)}
          className="h-full"
        />

        <HousekeepingCompletionCard
          data={hkCompletionRes?.data || staffData?.housekeeping}
          isLoading={isHkLoading || isStaffLoading}
          onExport={() => setIsPdfModalOpen(true)}
          className="h-full"
        />
      </div>

      {/* ========================================================================= */}
      {/* 4. DEPARTMENTAL ANALYTICS (12-COL GRID)                                   */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 w-full items-stretch animate-in fade-in duration-300">
        <div className="lg:col-span-5 flex flex-col">
          <RoomStatusDonutCard
            data={roomStatusRes?.data}
            isLoading={isRoomStatusLoading}
            onExport={() => setIsPdfModalOpen(true)}
            className="h-full w-full"
          />
        </div>

        <div className="lg:col-span-7 flex flex-col">
          <RevenueByServiceChart
            data={revenueByServiceProcessedData}
            isLoading={isRevenueByServiceLoading}
            onExport={() => setIsPdfModalOpen(true)}
            tick={renderOccupancyXAxisTick}
            padding={{ left: 16, right: 16 }}
            interval={granularity === 'month' || (granularity === 'day' && occupancyChartData.length <= 14) ? 0 : 'preserveEnd'}
            className="h-full w-full"
          />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. PERFORMANCE & GUEST SATISFACTION                                        */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 w-full items-stretch animate-in fade-in duration-300">
        <RevParVsAdrChart
          data={finalRevParVsAdrPoints}
          isLoading={isRevParVsAdrLoading}
          onExport={() => setIsPdfModalOpen(true)}
          tick={renderOccupancyXAxisTick}
          padding={{ left: 16, right: 16 }}
          interval={granularity === 'month' || (granularity === 'day' && occupancyChartData.length <= 14) ? 0 : 'preserveEnd'}
          className="h-full"
        />

        <GuestSatisfactionCard
          data={guestSatisfactionRes?.data}
          isLoading={isGuestSatisfactionLoading}
          onExport={() => setIsPdfModalOpen(true)}
          className="h-full"
        />
      </div>

      {/* ========================================================================= */}
      {/* 6. LAST ROW: INVOICE SUMMARY & HOTEL HEALTH (50/50 DESKTOP EQUAL SPLIT)    */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 w-full items-stretch animate-in fade-in duration-300">
        <InvoiceSummaryPieChart
          summary={invoiceSummary?.counts}
          amounts={invoiceSummary?.amounts}
          isLoading={isInvoiceSummaryLoading}
          onExport={() => setIsPdfModalOpen(true)}
          className="h-full w-full"
        />

        <HotelHealthSection
          healthData={widgets?.hotelHealth}
          stats={roomStats}
          isLoading={isDashboardLoading || isRoomStatsLoading}
          onExport={() => setIsPdfModalOpen(true)}
          className="h-full w-full"
        />
      </div>

      {/* 9. PDF Export Options Dialog Modal (100% INTACT) */}
      <Dialog open={isPdfModalOpen} onOpenChange={(open) => {
        setIsPdfModalOpen(open);
        if (open) setPdfInlineError(null);
      }}>
        <DialogContent className="sm:max-w-md rounded-[24px] font-poppins">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold font-poppins">
              <FileText className="w-5 h-5 text-primary" />
              {t('pdfModal.title')}
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-4 py-2 text-xs font-poppins">
            {/* Human-Readable Date Range Card with Month in Letters */}
            <div className="flex items-center gap-2.5 p-3 bg-muted/40 dark:bg-accent/40 rounded-2xl border border-border/70">
              <div className="size-8 rounded-xl bg-card border border-border/80 flex items-center justify-center text-primary shrink-0 shadow-2xs">
                <CalendarIcon size={16} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[11px] text-muted-foreground font-normal">{t('pdfModal.dateRangeLabel')}</span>
                <span className="text-xs font-semibold text-foreground truncate">
                  {dateRange?.from && dateRange?.to
                    ? `${formatDate(dateRange.from, locale)} – ${formatDate(dateRange.to, locale)}`
                    : formattedFrom && formattedTo
                      ? `${formattedFrom} – ${formattedTo}`
                      : t('pdfModal.noDateSelected')}
                </span>
              </div>
            </div>

            {/* Sections Selection with Clear Explanations */}
            <div className="flex flex-col gap-2">
              <label className="font-semibold text-foreground text-xs">{t('pdfModal.sectionsLabel')}</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  {
                    id: 'kpis' as const,
                    label: t('pdfModal.sections.kpis'),
                    description: t('pdfModal.sections.kpisDesc'),
                  },
                  {
                    id: 'invoices' as const,
                    label: t('pdfModal.sections.invoices'),
                    description: t('pdfModal.sections.invoicesDesc'),
                  },
                  {
                    id: 'staff' as const,
                    label: t('pdfModal.sections.staff'),
                    description: t('pdfModal.sections.staffDesc'),
                  },
                  {
                    id: 'trend' as const,
                    label: t('pdfModal.sections.trend'),
                    description: t('pdfModal.sections.trendDesc'),
                  },
                ].map((item) => {
                  const isChecked = pdfSections.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex items-start gap-2.5 p-3 rounded-2xl border cursor-pointer transition-all font-poppins ${
                        isChecked
                          ? 'border-primary/50 bg-primary/5 shadow-2xs'
                          : 'border-border/70 bg-card hover:bg-accent/40'
                      }`}
                    >
                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={() => handleToggleSection(item.id)}
                        className="mt-0.5"
                      />
                      <div className="flex flex-col min-w-0">
                        <span className="font-medium text-foreground text-xs">{item.label}</span>
                        <span className="text-[10px] text-muted-foreground leading-tight mt-0.5">
                          {item.description}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Trend Granularity with Crisp White Dropdown */}
            {pdfSections.includes('trend') && (
              <div className="flex flex-col gap-1.5 pt-1 font-poppins">
                <div className="flex flex-col">
                  <label className="font-semibold text-foreground text-xs">{t('pdfModal.trendRollup')}</label>
                  <span className="text-[10px] text-muted-foreground">{t('pdfModal.trendRollupDesc')}</span>
                </div>
                <Select value={pdfBy} onValueChange={(v) => {
                  setPdfBy(v as 'day' | 'week' | 'month');
                  setPdfInlineError(null);
                }}>
                  <SelectTrigger className="w-full h-10 rounded-xl bg-white dark:bg-card border-border shadow-2xs font-poppins">
                    <SelectValue placeholder={t('pdfModal.trendRollup')} />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-card border border-border shadow-lg rounded-xl font-poppins">
                    <SelectItem value="day">{t('pdfModal.dailyBreakdown')}</SelectItem>
                    <SelectItem value="week">{t('pdfModal.weeklyRollup')}</SelectItem>
                    <SelectItem value="month">{t('pdfModal.monthlyRollup')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Inline Validation Error Banner */}
            {pdfInlineError && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-medium animate-in fade-in duration-150">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{pdfInlineError}</span>
              </div>
            )}
          </div>

          <DialogFooter className="m-0 px-0 pt-3 pb-2 flex flex-row items-center gap-3 sm:gap-3 border-t-0 bg-transparent font-poppins">
            <Button
              variant="outline"
              onClick={() => setIsPdfModalOpen(false)}
              className="flex-1 !h-10 rounded-full font-medium border-border/80 bg-card text-foreground hover:bg-[var(--secondary-hover)] hover:border-primary/40 hover:text-foreground cursor-pointer transition-all active:scale-[0.99] font-poppins"
            >
              {tCommon('cancel')}
            </Button>
            <Button
              onClick={handleDownloadPdf}
              disabled={downloadPdfMutation.isPending}
              className="flex-1 !h-10 rounded-full bg-primary text-primary-foreground font-medium shadow-xs hover:bg-[var(--primary-hover)] cursor-pointer transition-all active:scale-[0.99] font-poppins"
            >
              {downloadPdfMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                  {t('generatingPdf')}
                </>
              ) : (
                t('downloadPdf')
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}