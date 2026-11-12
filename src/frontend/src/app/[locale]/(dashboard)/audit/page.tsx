// frontend/src/app/[locale]/(dashboard)/audit/page.tsx
'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import { SearchInput } from '@/components/ui/SearchInput';
import { format } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import { RefreshCcw, ChevronDown, Calendar as CalendarIcon, Download, Loader2 } from 'lucide-react';
import { useToastStore } from '@/store/toast.store';
import { useAuditLogsQuery, useDownloadAuditPdf } from '@/hooks/audit/useAuditLogs';
import { AuditTable } from '@/components/audit/AuditTable';
import { AuditAction, AuditEntity } from '@/types/audit';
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
import { formatApiError, formatAuditAction, formatAuditEntity, formatDate } from '@/lib/i18n/formatters';

function AuditPageContent() {
  const locale = useLocale();
  const tAudit = useTranslations('Audit');
  const tEnums = useTranslations('Enums');
  const tToasts = useTranslations('Toasts');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const addToast = useToastStore((s) => s.addToast);

  const urlSearch = searchParams.get('search') || '';
  const urlPage = Number(searchParams.get('page')) || 1;

  const [limit, setLimit] = useState(10);
  const [entityFilter, setEntityFilter] = useState<string>('ALL');
  const [actionFilter, setActionFilter] = useState<string>('ALL');

  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [localStartDate, setLocalStartDate] = useState<Date | undefined>();
  const [localEndDate, setLocalEndDate] = useState<Date | undefined>();
  const [isDateOpen, setIsDateOpen] = useState(false);

  const fromDate = dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd') : undefined;
  const toDate = dateRange?.to ? format(dateRange.to, 'yyyy-MM-dd') : undefined;

  const filters = React.useMemo(
    () => ({
      page: urlPage,
      limit,
      entity: entityFilter === 'ALL' ? undefined : (entityFilter as AuditEntity),
      action: actionFilter === 'ALL' ? undefined : (actionFilter as AuditAction),
      search: urlSearch || undefined,
      from: fromDate,
      to: toDate,
    }),
    [urlPage, limit, entityFilter, actionFilter, urlSearch, fromDate, toDate],
  );

  const { data, isLoading, isFetching, refetch } = useAuditLogsQuery(filters);
  const downloadPdfMutation = useDownloadAuditPdf();

  const handleRefresh = () => {
    setEntityFilter('ALL');
    setActionFilter('ALL');
    setDateRange(undefined);
    setLocalStartDate(undefined);
    setLocalEndDate(undefined);
    setIsDateOpen(false);
    router.replace(pathname, { scroll: false });
    refetch();
    addToast(tToasts('auditLogRefreshed'), 'success');
  };

  const handleExportPdf = async () => {
    try {
      await downloadPdfMutation.mutateAsync({
        entity: filters.entity,
        action: filters.action,
        from: filters.from,
        to: filters.to,
      });
      addToast(tToasts('auditPdfDownloaded'), 'success');
    } catch (err) {
      const message = formatApiError(err, locale);
      addToast(message, 'error');
    }
  };

  const total = data?.meta.total ?? 0;

  return (
    <div className="flex flex-col gap-4 lg:h-full lg:overflow-hidden font-poppins">
      <section className="flex-1 flex flex-col min-h-0 overflow-visible lg:overflow-y-auto relative bg-transparent lg:bg-card p-0 lg:p-6 rounded-none lg:rounded-[24px] border-0 lg:border lg:border-border/50 shadow-none lg:shadow-xs">
        <div className="flex flex-col shrink-0">
          {/* Header & Actions */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base lg:text-lg font-semibold tracking-tight text-foreground font-poppins">
              {tAudit('title')}
            </h2>

            <button
              type="button"
              onClick={handleRefresh}
              className="w-7 h-7 rounded-full border border-muted-foreground/40 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/60 transition-colors cursor-pointer bg-transparent outline-none focus:outline-none"
              aria-label={tAudit('title')}
            >
              <RefreshCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Search + Filters Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 w-full">
            {/* Search */}
            <SearchInput
              placeholder={tAudit('searchPlaceholder')}
              containerClassName="w-full lg:flex-1 lg:max-w-xl"
              className="h-10 rounded-full text-sm font-poppins"
            />

            {/* Filter group aligned right */}
            <div className="flex items-center gap-3 w-full lg:w-auto lg:ml-auto flex-wrap sm:flex-nowrap">
              {/* Filter by Date */}
              <Popover
                open={isDateOpen}
                onOpenChange={(open) => {
                  setIsDateOpen(open);
                  if (open) {
                    setLocalStartDate(dateRange?.from);
                    setLocalEndDate(dateRange?.to);
                  }
                }}
              >
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="!h-10 w-full sm:w-40 bg-card border-border rounded-full text-xs font-medium text-foreground justify-center gap-2 cursor-pointer hover:bg-secondary/50 font-poppins"
                  >
                    {dateRange?.from ? (
                      dateRange.to ? (
                        <>{formatDate(dateRange.from, locale)} - {formatDate(dateRange.to, locale)}</>
                      ) : (
                        <>{formatDate(dateRange.from, locale)}</>
                      )
                    ) : (
                      tAudit('filterByDate')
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
                  {/* Date Input Headers */}
                  <div className="flex items-center gap-2 mb-2">
                    <div className="flex-1 flex flex-col gap-0.5">
                      <span className="text-[10px] font-medium text-foreground leading-none">
                        {tAudit('startDate')} <span className="text-destructive">*</span>
                      </span>
                      <div className="flex items-center gap-1.5 h-8 px-3 bg-card border border-border rounded-full">
                        <CalendarIcon size={16} className="text-foreground shrink-0" />
                        <span className="text-xs text-muted-foreground font-normal">
                          {localStartDate ? formatDate(localStartDate, locale) : tAudit('from')}
                        </span>
                      </div>
                    </div>
                    <div className="w-[20px] shrink-0 flex items-center justify-center pt-3">
                      <div className="w-full h-px bg-border" />
                    </div>
                    <div className="flex-1 flex flex-col gap-0.5">
                      <span className="text-[10px] font-medium text-foreground leading-none">
                        {tAudit('endDate')} <span className="text-destructive">*</span>
                      </span>
                      <div className="flex items-center gap-1.5 h-8 px-3 bg-card border border-border rounded-full">
                        <CalendarIcon size={16} className="text-foreground shrink-0" />
                        <span className="text-xs text-muted-foreground font-normal">
                          {localEndDate ? formatDate(localEndDate, locale) : tAudit('to')}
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
                        return date > today;
                      }}
                    />
                    <Calendar
                      className="!p-1"
                      mode="single"
                      selected={localEndDate}
                      onSelect={setLocalEndDate}
                      disabled={(date) => {
                        if (!localStartDate) return true;
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        return date < localStartDate || date > today;
                      }}
                    />
                  </div>

                  {/* Popover Footer */}
                  <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-border">
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setLocalStartDate(undefined);
                        setLocalEndDate(undefined);
                        setDateRange(undefined);
                        const params = new URLSearchParams(searchParams.toString());
                        params.set('page', '1');
                        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
                        setIsDateOpen(false);
                      }}
                      className="h-8 px-3 text-xs rounded-full cursor-pointer hover:bg-secondary text-muted-foreground font-poppins"
                    >
                      {tAudit('clear')}
                    </Button>
                    <Button
                      onClick={() => {
                        if (localStartDate && localEndDate) {
                          setDateRange({ from: localStartDate, to: localEndDate });
                          const params = new URLSearchParams(searchParams.toString());
                          params.set('page', '1');
                          router.replace(`${pathname}?${params.toString()}`, { scroll: false });
                          setIsDateOpen(false);
                        }
                      }}
                      disabled={!localStartDate || !localEndDate}
                      className="h-8 px-4 text-xs font-semibold rounded-full bg-primary hover:bg-primary-hover text-primary-foreground cursor-pointer disabled:opacity-50 shadow-xs font-poppins"
                    >
                      {tAudit('apply')}
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>

              {/* Entity Select */}
              <Select
                value={entityFilter}
                onValueChange={(val) => {
                  setEntityFilter(val);
                  const params = new URLSearchParams(searchParams.toString());
                  params.set('page', '1');
                  router.replace(`${pathname}?${params.toString()}`, { scroll: false });
                }}
              >
                <SelectTrigger className="!h-10 w-full sm:w-40 bg-card border-border rounded-full text-xs font-medium text-foreground justify-center gap-2 hover:bg-secondary/50 font-poppins">
                  <SelectValue placeholder={tAudit('entityPlaceholder')} />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-popover-foreground font-poppins">
                  <SelectItem value="ALL">{tAudit('allEntities')}</SelectItem>
                  <SelectItem value="Reservation">{formatAuditEntity('Reservation', tEnums)}</SelectItem>
                  <SelectItem value="Room">{formatAuditEntity('Room', tEnums)}</SelectItem>
                  <SelectItem value="SeasonalPrice">{formatAuditEntity('SeasonalPrice', tEnums)}</SelectItem>
                  <SelectItem value="Guest">{formatAuditEntity('Guest', tEnums)}</SelectItem>
                  <SelectItem value="Invoice">{formatAuditEntity('Invoice', tEnums)}</SelectItem>
                  <SelectItem value="Payment">{formatAuditEntity('Payment', tEnums)}</SelectItem>
                  <SelectItem value="User">{formatAuditEntity('User', tEnums)}</SelectItem>
                  <SelectItem value="HouseKeepingTask">{formatAuditEntity('HouseKeepingTask', tEnums)}</SelectItem>
                </SelectContent>
              </Select>

              {/* Action Select */}
              <Select
                value={actionFilter}
                onValueChange={(val) => {
                  setActionFilter(val);
                  const params = new URLSearchParams(searchParams.toString());
                  params.set('page', '1');
                  router.replace(`${pathname}?${params.toString()}`, { scroll: false });
                }}
              >
                <SelectTrigger className="!h-10 w-full sm:w-40 bg-card border-border rounded-full text-xs font-medium text-foreground justify-center gap-2 hover:bg-secondary/50 font-poppins">
                  <SelectValue placeholder={tAudit('actionPlaceholder')} />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-popover-foreground font-poppins">
                  <SelectItem value="ALL">{tAudit('allActions')}</SelectItem>
                  <SelectItem value="CREATE">{formatAuditAction('CREATE', tEnums)}</SelectItem>
                  <SelectItem value="UPDATE">{formatAuditAction('UPDATE', tEnums)}</SelectItem>
                  <SelectItem value="STATUS_CHANGE">{formatAuditAction('STATUS_CHANGE', tEnums)}</SelectItem>
                  <SelectItem value="DELETE">{formatAuditAction('DELETE', tEnums)}</SelectItem>
                </SelectContent>
              </Select>

              {/* Export PDF Button */}
              <button
                type="button"
                disabled={downloadPdfMutation.isPending}
                onClick={handleExportPdf}
                className="flex items-center justify-center gap-2 px-5 h-10 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm rounded-full transition-all duration-150 active:scale-[0.97] border border-transparent cursor-pointer whitespace-nowrap shrink-0 shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed font-poppins"
              >
                {downloadPdfMutation.isPending ? (
                  <Loader2 size={16} className="animate-spin text-current shrink-0" />
                ) : (
                  <Download size={16} strokeWidth={2.5} className="text-current shrink-0" />
                )}
                <span>
                  {downloadPdfMutation.isPending ? tAudit('exportingPdf') : tAudit('exportPdf')}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Table Content */}
        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-muted-foreground font-semibold border-t border-border">
            <span className="animate-pulse">{tAudit('loadingRecords')}</span>
          </div>
        ) : (
          <AuditTable
            logs={data?.data ?? []}
            page={urlPage}
            limit={limit}
            total={total}
            onPageChange={(newPage) => {
              const params = new URLSearchParams(searchParams.toString());
              params.set('page', newPage.toString());
              router.replace(`${pathname}?${params.toString()}`, { scroll: false });
            }}
            onLimitChange={setLimit}
            isFetching={isFetching}
          />
        )}
      </section>
    </div>
  );
}

export default function AuditPage() {
  const tAudit = useTranslations('Audit');
  return (
    <Suspense fallback={<div className="p-8 text-muted-foreground animate-pulse font-semibold">{tAudit('loadingRecords')}</div>}>
      <AuditPageContent />
    </Suspense>
  );
}
