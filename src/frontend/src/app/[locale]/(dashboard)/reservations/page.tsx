'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, usePathname } from '@/i18n/routing';
import { useSearchParams } from 'next/navigation';
import { format } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import { useLocale, useTranslations } from 'next-intl';

import { useToastStore } from '@/store/toast.store';
import { useReservationsQuery, useReservationStatsQuery } from '@/hooks/reservations/useReservations';
import { ReservationsStats } from '@/components/reservations/ReservationsStats';
import { ReservationsTable } from '@/components/reservations/ReservationsTable';
import { NewBookingWizard } from '@/components/reservations/NewBookingWizard';
import { ReservationStatus } from '@/types/reservations';
import { Plus, RefreshCcw, ChevronDown, Calendar as CalendarIcon } from 'lucide-react';
import { SearchInput } from '@/components/ui/SearchInput';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FilterCalendar as Calendar } from '@/components/ui/filter-calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatReservationStatus, formatDate } from '@/lib/i18n/formatters';
import { usePageTour } from '@/components/guidance/useGuidanceStore';

interface FilterState {
  status?: ReservationStatus | '';
}

type ActiveView = 'LIST' | 'CREATE' | 'EDIT';

const RESERVATION_STATUSES: ReservationStatus[] = [
  'CONFIRMED',
  'PENDING',
  'CHECKED_IN',
  'CHECKED_OUT',
  'CANCELLED',
  'NO_SHOW',
];

function ReservationsPageContent() {
  const locale = useLocale();
  const tReservations = useTranslations('Reservations');
  const tEnums = useTranslations('Enums');

  // Automatically triggers first-encounter step-by-step guidance for Reservations
  usePageTour('RESERVATIONS');

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const addToast = useToastStore((state) => state.addToast);

  const urlSearch = searchParams.get('search') || '';
  const urlPage = Number(searchParams.get('page')) || 1;

  const [limit, setLimit] = useState(5);
  const [filters, setFilters] = useState<FilterState>({
    status: '',
  });
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [localStartDate, setLocalStartDate] = useState<Date | undefined>();
  const [localEndDate, setLocalEndDate] = useState<Date | undefined>();
  const [isDateOpen, setIsDateOpen] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>('LIST');

  const { data: statsData, isLoading: isStatsLoading, refetch: refetchStats } = useReservationStatsQuery();

  const fromDate = dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd') : undefined;
  const toDate = dateRange?.to ? format(dateRange.to, 'yyyy-MM-dd') : undefined;

  const {
    data: tableData,
    isLoading: isTableLoading,
    isFetching: isTableFetching,
    refetch: refetchTable,
  } = useReservationsQuery({
    page: urlPage,
    limit,
    status: filters.status || undefined,
    search: urlSearch || undefined,
    from: fromDate,
    to: toDate,
  });

  const handleApplyFilters = (newFilters: FilterState) => {
    setFilters(newFilters);
  };

  const handleRefresh = () => {
    setFilters({ status: '' });
    setDateRange(undefined);
    setLocalStartDate(undefined);
    setLocalEndDate(undefined);
    setIsDateOpen(false);
    router.replace(pathname, { scroll: false });
    refetchStats();
    refetchTable();
    addToast(tReservations('refreshedToast'), 'success');
  };

  const reservationsList = tableData?.data || [];
  const totalReservations = tableData?.meta?.total || 0;

  return (
    <div className="flex flex-col gap-6 lg:h-full lg:overflow-hidden">

      {activeView === 'LIST' && (
        <div data-tour="reservations-stats" className="shrink-0 animate-in fade-in slide-in-from-top-4 duration-300">
          <h2 className="lg:hidden text-[14px] text-center leading-5 font-medium text-foreground mb-4">
            {tReservations('overview')}
          </h2>
          <ReservationsStats stats={statsData?.data} isLoading={isStatsLoading} />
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
              {/* Title + Refresh */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-base lg:text-lg font-medium tracking-tight text-foreground font-sans">
                  {tReservations('reservationList')}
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
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6 w-full">
                {/* Search */}
                <div data-tour="reservations-search" className="w-full lg:flex-1 lg:max-w-xl">
                  <SearchInput
                    placeholder={tReservations('searchPlaceholder')}
                    containerClassName="w-full"
                    className="h-10 rounded-full text-sm"
                  />
                </div>

                <div data-tour="reservations-filters" className="flex items-center gap-3 w-full lg:w-auto lg:ml-auto">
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
                          tReservations('filterByDate')
                        )}
                        <ChevronDown size={14} className="text-muted-foreground" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      side="bottom"
                      align="center"
                      collisionPadding={16}
                      className="w-auto max-w-[calc(100vw-32px)] overflow-y-auto overflow-x-auto bg-popover text-popover-foreground border border-border rounded-3xl z-10000 p-4 shadow-xl"
                      style={{
                        maxHeight: 'min(460px, var(--radix-popover-content-available-height, 80vh))',
                      }}
                    >
                      {/* Input Fields */}
                      <div className="flex items-center gap-2 mb-2">
                        <div className="flex-1 flex flex-col gap-0.5">
                          <span className="text-[10px] font-medium text-foreground leading-none">
                            {tReservations('startDate')} <span className="text-destructive">*</span>
                          </span>
                          <div className="flex items-center gap-1.5 h-8 px-3 bg-card border border-border rounded-full">
                            <CalendarIcon size={16} className="text-foreground shrink-0" />
                            <span className="text-xs text-muted-foreground font-normal">
                              {localStartDate ? formatDate(localStartDate, locale) : tReservations('from')}
                            </span>
                          </div>
                        </div>
                        <div className="w-[20px] shrink-0 flex items-center justify-center pt-3">
                          <div className="w-full h-px bg-border" />
                        </div>
                        <div className="flex-1 flex flex-col gap-0.5">
                          <span className="text-[10px] font-medium text-foreground leading-none">
                            {tReservations('endDate')} <span className="text-destructive">*</span>
                          </span>
                          <div className="flex items-center gap-1.5 h-8 px-3 bg-card border border-border rounded-full">
                            <CalendarIcon size={16} className="text-foreground shrink-0" />
                            <span className="text-xs text-muted-foreground font-normal">
                              {localEndDate ? formatDate(localEndDate, locale) : tReservations('to')}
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
                            if (!localStartDate) return true;
                            return date <= localStartDate;
                          }}
                        />
                      </div>

                      {/* Footer */}
                      <div className="flex items-center justify-end gap-3 pt-3 mt-3 border-t border-border">
                        <button
                          type="button"
                          onClick={() => {
                            setLocalStartDate(undefined);
                            setLocalEndDate(undefined);
                            setDateRange(undefined);
                            const params = new URLSearchParams(searchParams.toString());
                            params.set('page', '1');
                            router.replace(`${pathname}?${params.toString()}`, { scroll: false });
                            setIsDateOpen(false);
                          }}
                          className="px-4 h-8 bg-secondary text-muted-foreground font-medium text-xs rounded-full transition-all hover:bg-neutral-200/80 dark:hover:bg-secondary/80 hover:text-foreground cursor-pointer"
                        >
                          {tReservations('clear')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDateRange({ from: localStartDate, to: localEndDate });
                            const params = new URLSearchParams(searchParams.toString());
                            params.set('page', '1');
                            router.replace(`${pathname}?${params.toString()}`, { scroll: false });
                            setIsDateOpen(false);
                          }}
                          className="px-4 h-8 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-xs rounded-full transition-all cursor-pointer shadow-xs"
                        >
                          {tReservations('apply')}
                        </button>
                      </div>
                    </PopoverContent>
                  </Popover>

                  {/* Status Select */}
                  <Select
                    value={filters.status || 'ALL'}
                    onValueChange={(val) => {
                      handleApplyFilters({
                        status: val === 'ALL' ? '' : (val as ReservationStatus),
                      });
                    }}
                  >
                    <SelectTrigger className="!h-10 w-full lg:w-40 bg-card border-border rounded-full text-xs font-medium text-foreground justify-center gap-2 hover:bg-secondary/50">
                      <SelectValue placeholder={tReservations('status')} />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border text-popover-foreground">
                      <SelectItem value="ALL">{tReservations('allStatuses')}</SelectItem>
                      {RESERVATION_STATUSES.map((st) => (
                        <SelectItem key={st} value={st}>
                          {formatReservationStatus(st, tEnums)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {/* New Booking Button */}
                  <button
                    data-tour="reservations-add-btn"
                    type="button"
                    onClick={() => setActiveView('CREATE')}
                    className="flex items-center justify-center gap-2 px-5 h-10 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm rounded-full transition-all duration-150 active:scale-[0.97] border border-transparent cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
                  >
                    <Plus size={16} strokeWidth={2.5} className="text-primary-foreground shrink-0" />
                    <span>{tReservations('newBooking')}</span>
                  </button>
                </div>
              </div>
            </div>

            {isTableLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center py-20 text-muted-foreground font-semibold border-t-[1.5px] border-border">
                <span className="animate-pulse">{tReservations('loadingReservations')}</span>
              </div>
            ) : (
              <div data-tour="reservations-table" className="flex-1 min-h-0 flex flex-col">
                <ReservationsTable
                  reservations={reservationsList}
                  page={urlPage}
                  limit={limit}
                  total={totalReservations}
                  onPageChange={(newPage) => {
                    const params = new URLSearchParams(searchParams.toString());
                    params.set('page', newPage.toString());
                    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
                  }}
                  onLimitChange={setLimit}
                  onRowClick={(id) => router.push(`/reservations/${id}`)}
                  onGuestClick={(guestId) => router.push(`/guests/${guestId}`)}
                  isFetching={isTableFetching}
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => setActiveView('CREATE')}
              aria-label={tReservations('newBooking')}
              className="lg:hidden fixed right-8.75 bottom-8 z-30 w-12.5 h-12.5 rounded-small bg-[#D4F88F] hover:bg-[#c2ed8a] text-black flex items-center justify-center p-3.25 shadow-sm transition active:scale-95 cursor-pointer"
            >
              <Plus size={24} strokeWidth={2.4} />
            </button>
          </>
        )}

        {activeView === 'CREATE' && (
          <NewBookingWizard onClose={() => setActiveView('LIST')} />
        )}

      </section>

    </div>
  );
}

export default function ReservationsPage() {
  const tReservations = useTranslations('Reservations');
  return (
    <Suspense fallback={<div className="p-8 text-muted-foreground animate-pulse font-semibold">{tReservations('loadingReservations')}</div>}>
      <ReservationsPageContent />
    </Suspense>
  );
}