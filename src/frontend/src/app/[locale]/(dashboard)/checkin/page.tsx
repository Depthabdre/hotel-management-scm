// frontend/src/app/[locale]/(dashboard)/checkin/page.tsx
'use client';

import React, { useState, Suspense, useEffect } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { format } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import { Search, RefreshCcw, ChevronDown, Calendar as CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FilterCalendar as Calendar } from '@/components/ui/filter-calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useLocale, useTranslations } from 'next-intl';

import { useToastStore } from '@/store/toast.store';
import { useReservationsQuery, useReservationDetailQuery } from '@/hooks/reservations/useReservations';
import { useActiveReservationsQuery } from '@/hooks/checkin/useActiveReservationsQuery';
import { ReservationsStats } from '@/components/reservations/ReservationsStats';
import { CheckInTable } from '@/components/checkin/CheckInTable';
import { CheckInWizard } from '@/components/checkin/CheckInWizard';
import { CheckOutDetailView } from '@/components/checkin/CheckOutDetailView';
import { CheckOutView } from '@/components/checkin/CheckOutView';
import { Reservation } from '@/types/reservations';
import { formatReservationStatus, formatDate } from '@/lib/i18n/formatters';
import { usePageTour } from '@/components/guidance/useGuidanceStore';
import { cn } from '@/lib/utils';

type ActiveView = 'LIST' | 'WIZARD' | 'CHECKOUT_DETAIL' | 'CHECKOUT_FOLIO';

interface FilterState {
  status?: string;
}

function CheckInPageContent() {
  const locale = useLocale();
  const tCheckIn = useTranslations('CheckIn');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');

  // Automatically triggers first-encounter step-by-step guidance for Check-In
  usePageTour('CHECKIN');

  const addToast = useToastStore((state) => state.addToast);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [activeView, setActiveView] = useState<ActiveView>('LIST');
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);

  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const reservationIdParam = searchParams?.get('reservationId');
  const parsedResId = reservationIdParam ? Number(reservationIdParam) : 0;

  const { data: resDetailData, isSuccess: isResDetailSuccess } = useReservationDetailQuery(parsedResId, !!parsedResId);

  useEffect(() => {
    if (isResDetailSuccess && resDetailData?.data) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedReservation(resDetailData.data);
      setActiveView('WIZARD');
      
      // Clean up URL to avoid re-triggering if they close the wizard
      if (reservationIdParam) {
        const newParams = new URLSearchParams(searchParams.toString());
        newParams.delete('reservationId');
        router.replace(`${pathname}?${newParams.toString()}`);
      }
    }
  }, [isResDetailSuccess, resDetailData, reservationIdParam, pathname, router, searchParams]);

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<FilterState>({
    status: '',
  });
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [localStartDate, setLocalStartDate] = useState<Date | undefined>();
  const [localEndDate, setLocalEndDate] = useState<Date | undefined>();
  const [isDateOpen, setIsDateOpen] = useState(false);

  const { data: metricsData, isLoading: isMetricsLoading, refetch: refetchMetrics } = useReservationsQuery({
    limit: 100,
  });

  const fromDate = dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd') : undefined;
  const toDate = dateRange?.to ? format(dateRange.to, 'yyyy-MM-dd') : undefined;

  const {
    data: activeReservations,
    total: activeTotal,
    isLoading: isTableLoading,
    isFetching: isTableFetching,
    refetch: refetchTable,
  } = useActiveReservationsQuery({
    page,
    limit,
    status: filters.status || undefined,
    search: search || undefined,
    from: fromDate,
    to: toDate,
  });

  const handleApplyFilters = (newFilters: FilterState) => {
    setFilters(newFilters);
    setPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleRefresh = () => {
    setSearch('');
    setFilters({ status: '' });
    setDateRange(undefined);
    setLocalStartDate(undefined);
    setLocalEndDate(undefined);
    setIsDateOpen(false);
    setPage(1);
    refetchMetrics();
    refetchTable();
    addToast(tCheckIn('refreshSuccess'), 'success');
  };

  const handleCheckInClick = (res: Reservation) => {
    setSelectedReservation(res);
    setActiveView('WIZARD');
  };

  const handleCheckOutClick = (res: Reservation) => {
    setSelectedReservation(res);
    setActiveView('CHECKOUT_DETAIL');
  };

  const closeWizard = () => {
    setActiveView('LIST');
    setSelectedReservation(null);
  };

  return (
    <div className="flex flex-col gap-6 lg:h-full pb-2 lg:overflow-hidden lg:px-2 font-poppins">

      {activeView === 'LIST' && (
        <div data-tour="checkin-stats" className="shrink-0 animate-in fade-in slide-in-from-top-4 duration-300 lg:mb-0">
          <ReservationsStats reservations={metricsData?.data} isLoading={isMetricsLoading} />
        </div>
      )}

      <section className={cn(
        "flex-1 flex flex-col min-h-0 overflow-visible lg:overflow-y-auto relative transition-all duration-300",
        activeView === 'LIST'
          ? "bg-transparent lg:bg-card p-0 lg:p-6 rounded-none lg:rounded-[24px] border-0 lg:border lg:border-border/50 shadow-none lg:shadow-xs"
          : "bg-transparent"
      )}>

        {activeView === 'LIST' && (
          <>
            <div className="flex flex-col shrink-0">
              <div className="flex items-center justify-between mb-4 lg:mb-6">
                <h2 className="text-base lg:text-lg font-medium tracking-tight text-foreground">
                  {tCheckIn('selectReservation')}
                </h2>
                <button
                  type="button"
                  onClick={handleRefresh}
                  className="w-7 h-7 rounded-full border border-muted-foreground/40 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/60 transition-colors cursor-pointer bg-transparent outline-none focus:outline-none"
                  aria-label="Refresh list"
                >
                  <RefreshCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Search + Filters */}
              <div data-tour="checkin-filters" className="flex flex-wrap items-center justify-between gap-3 mb-6">
                {/* Search */}
                <div className="relative w-full lg:flex-1 lg:max-w-151.25">
                  <span className="absolute inset-y-0 left-4 flex items-center text-muted-foreground">
                    <Search size={18} strokeWidth={2.5} />
                  </span>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder={tCheckIn('searchPlaceholder')}
                    className="w-full bg-card pl-10 pr-4 h-10 border border-border rounded-full text-sm text-foreground font-normal outline-none focus:border-primary transition-all placeholder:text-muted-foreground"
                  />
                </div>

                <div className="flex items-center gap-3 w-full lg:w-auto lg:ml-auto">
                  {/* Filter by Date */}
                  <Popover open={isDateOpen} onOpenChange={(open) => {
                    setIsDateOpen(open);
                    if (open) {
                      setLocalStartDate(dateRange?.from);
                      setLocalEndDate(dateRange?.to);
                    }
                  }}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="!h-10 w-full lg:w-40 bg-card border-border rounded-full text-xs font-medium text-foreground justify-center gap-2 cursor-pointer hover:bg-secondary/50"
                      >
                        {dateRange?.from ? (
                          dateRange.to ? (
                            <>{formatDate(dateRange.from, locale)} - {formatDate(dateRange.to, locale)}</>
                          ) : (
                            <>{formatDate(dateRange.from, locale)}</>
                          )
                        ) : (
                          tCheckIn('filterByDate')
                        )}
                        <ChevronDown size={14} className="text-muted-foreground" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      side="bottom"
                      align="center"
                      collisionPadding={16}
                      className="w-auto max-w-[calc(100vw-32px)] overflow-y-auto overflow-x-auto bg-popover text-popover-foreground border border-border rounded-3xl z-[10000] p-4 shadow-xl font-poppins"
                      style={{
                        maxHeight: 'min(460px, var(--radix-popover-content-available-height, 80vh))',
                      }}
                    >
                      {/* Input Fields */}
                      <div className="flex items-center gap-2 mb-2">
                        <div className="flex-1 flex flex-col gap-0.5">
                          <span className="text-[10px] font-medium text-foreground leading-none">
                            {tCheckIn('startDate')} <span className="text-destructive">*</span>
                          </span>
                          <div className="flex items-center gap-1.5 h-8 px-3 bg-card border border-border rounded-full">
                            <CalendarIcon size={16} className="text-foreground shrink-0" />
                            <span className="text-xs text-muted-foreground font-normal">
                              {localStartDate ? formatDate(localStartDate, locale) : tCheckIn('from')}
                            </span>
                          </div>
                        </div>
                        <div className="w-[20px] shrink-0 flex items-center justify-center pt-3">
                          <div className="w-full h-px bg-border" />
                        </div>
                        <div className="flex-1 flex flex-col gap-0.5">
                          <span className="text-[10px] font-medium text-foreground leading-none">
                            {tCheckIn('endDate')} <span className="text-destructive">*</span>
                          </span>
                          <div className="flex items-center gap-1.5 h-8 px-3 bg-card border border-border rounded-full">
                            <CalendarIcon size={16} className="text-foreground shrink-0" />
                            <span className="text-xs text-muted-foreground font-normal">
                              {localEndDate ? formatDate(localEndDate, locale) : tCheckIn('to')}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Calendars */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Calendar
                          className="!p-1"
                          mode="single"
                          selected={localStartDate}
                          onSelect={setLocalStartDate}
                          disabled={(date) => {
                            const today = new Date();
                            today.setHours(0, 0, 0, 0);
                            return date < today;
                          }}
                        />
                        <Calendar
                          className="!p-1"
                          mode="single"
                          selected={localEndDate}
                          onSelect={setLocalEndDate}
                          disabled={(date) => {
                            const minAllowed = localStartDate || new Date();
                            const threshold = new Date(minAllowed);
                            threshold.setHours(0, 0, 0, 0);
                            return date < threshold;
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-border">
                        <Button
                          variant="ghost"
                          onClick={() => {
                            setLocalStartDate(undefined);
                            setLocalEndDate(undefined);
                            setDateRange(undefined);
                            setPage(1);
                            setIsDateOpen(false);
                          }}
                          className="h-8 px-3 text-xs rounded-full cursor-pointer hover:bg-secondary text-muted-foreground"
                        >
                          {tCommon('clear')}
                        </Button>
                        <Button
                          onClick={() => {
                            if (localStartDate && localEndDate) {
                              setDateRange({ from: localStartDate, to: localEndDate });
                              setPage(1);
                              setIsDateOpen(false);
                            }
                          }}
                          disabled={!localStartDate || !localEndDate}
                          className="h-8 px-4 text-xs font-semibold rounded-full bg-primary hover:bg-primary-hover text-primary-foreground cursor-pointer disabled:opacity-50"
                        >
                          {tCommon('apply')}
                        </Button>
                      </div>
                    </PopoverContent>
                  </Popover>

                  {/* Status Select */}
                  <Select
                    value={filters.status || 'ALL'}
                    onValueChange={(val) => {
                      handleApplyFilters({
                        status: val === 'ALL' ? '' : val,
                      });
                    }}
                  >
                    <SelectTrigger aria-label={tCheckIn('tableStatus')} className="!h-10 w-full lg:w-40 bg-card border-border rounded-full text-xs font-medium text-foreground justify-center gap-2 hover:bg-secondary/50">
                      <SelectValue placeholder={tCheckIn('tableStatus')} />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border text-popover-foreground font-poppins">
                      <SelectItem value="ALL">{tCheckIn('allStatuses')}</SelectItem>
                      <SelectItem value="CONFIRMED">{formatReservationStatus('CONFIRMED', tEnums)}</SelectItem>
                      <SelectItem value="CHECKED_IN">{formatReservationStatus('CHECKED_IN', tEnums)}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

              {isTableLoading ? (
                <div className="flex-1 flex flex-col items-center justify-center py-20 text-muted-foreground font-semibold border-t-[1.5px] border-border">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" />
                    <span className="animate-pulse">{tCommon('loading')}</span>
                  </div>
                </div>
              ) : (
                <div data-tour="checkin-table" className="flex-1 min-h-0 flex flex-col">
                  <CheckInTable
                    reservations={activeReservations}
                    page={page}
                    limit={limit}
                    total={activeTotal}
                    onPageChange={setPage}
                    onLimitChange={setLimit}
                    onCheckIn={handleCheckInClick}
                    onCheckOut={handleCheckOutClick}
                    isFetching={isTableFetching}
                  />
                </div>
              )}
            </>
        )}

            {activeView === 'WIZARD' && selectedReservation && (
              <CheckInWizard
                reservation={selectedReservation}
                onClose={closeWizard}
              />
            )}

            {activeView === 'CHECKOUT_DETAIL' && selectedReservation && (
              <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
                <CheckOutDetailView
                  reservation={selectedReservation}
                  onClose={closeWizard}
                  onViewFolioSummary={() => setActiveView('CHECKOUT_FOLIO')}
                />
              </div>
            )}

            {activeView === 'CHECKOUT_FOLIO' && selectedReservation && (
              <div className="flex-1 min-h-0 overflow-hidden">
                <CheckOutView
                  reservation={selectedReservation}
                  onClose={() => setActiveView('CHECKOUT_DETAIL')}
                />
              </div>
            )}

          </section>

    </div>
  );
}

export default function CheckInPage() {
  const tCheckIn = useTranslations('CheckIn');
  return (
    <Suspense fallback={<div className="p-8 text-muted-foreground animate-pulse font-semibold font-poppins">{tCheckIn('loadingFrontDesk')}</div>}>
      <CheckInPageContent />
    </Suspense>
  );
}