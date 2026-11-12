// frontend/src/components/checkin/CheckInTable.tsx
'use client';

import React from 'react';
import { Reservation, ReservationStatus } from '@/types/reservations';
import { LogIn, LogOut } from 'lucide-react';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { useLocale, useTranslations } from 'next-intl';
import { formatReservationStatus, formatDate } from '@/lib/i18n/formatters';

export interface CheckInTableProps {
  reservations: Reservation[];
  page: number;
  limit: number;
  total: number;
  onPageChange: (newPage: number) => void;
  onLimitChange: (newLimit: number) => void;
  onCheckIn: (reservation: Reservation) => void;
  onCheckOut: (reservation: Reservation) => void;
  isFetching?: boolean;
}

const STATUS_STYLES: Record<ReservationStatus, { badge: string; line: string }> = {
  CONFIRMED: {
    badge: 'bg-green-200 border-green-400 text-txt-primary dark:bg-emerald-950/50 dark:border-emerald-700/60 dark:text-emerald-300',
    line: 'bg-green-400',
  },
  PENDING: {
    badge: 'bg-yellow-200 border-yellow-400 text-txt-primary dark:bg-amber-950/50 dark:border-amber-700/60 dark:text-amber-300',
    line: 'bg-yellow-400',
  },
  CANCELLED: {
    badge: 'bg-red-200 border-red-400 text-txt-primary dark:bg-rose-950/50 dark:border-rose-700/60 dark:text-rose-300',
    line: 'bg-red-400',
  },
  CHECKED_IN: {
    badge: 'bg-purple-200 border-purple-400 text-txt-primary dark:bg-purple-950/50 dark:border-purple-700/60 dark:text-purple-300',
    line: 'bg-purple-400',
  },
  CHECKED_OUT: {
    badge: 'bg-blue-200 border-blue-400 text-txt-primary dark:bg-blue-950/50 dark:border-blue-700/60 dark:text-blue-300',
    line: 'bg-blue-400',
  },
  NO_SHOW: {
    badge: 'bg-secondary dark:bg-[#354141] text-muted-foreground dark:text-neutral-300 border-border dark:border-[#485757]',
    line: 'bg-muted',
  },
};

export function CheckInTable({
  reservations,
  page,
  limit,
  total,
  onPageChange,
  onLimitChange,
  onCheckIn,
  onCheckOut,
  isFetching = false,
}: CheckInTableProps) {
  const locale = useLocale();
  const tCheckIn = useTranslations('CheckIn');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');

  const totalPages = Math.ceil(total / limit) || 1;

  const getPaginationItems = (currentPage: number, lastPage: number) => {
    if (lastPage <= 3) return Array.from({ length: lastPage }, (_, i) => i + 1);
    if (currentPage === 1) return [1, 2, 3];
    if (currentPage === lastPage) return [lastPage - 2, lastPage - 1, lastPage];
    return [currentPage - 1, currentPage, currentPage + 1];
  };

  const formatDisplayDate = (dateStr: string) => {
    return formatDate(dateStr, locale);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 font-poppins">
      {/* Mobile View */}
      <div className="lg:hidden flex flex-col gap-5 items-center">
        {reservations.length === 0 ? (
          <div className="py-14 text-center text-muted-foreground font-medium">
            {tCheckIn('noReservations')}
          </div>
        ) : (
          reservations.map((res) => {
            const statusMeta = STATUS_STYLES[res.status] || STATUS_STYLES.NO_SHOW;

            return (
              <article
                key={res.id}
                className="relative w-full max-w-[337px] rounded-medium bg-card border border-border/50 shadow-sm px-[18px] py-4 overflow-visible"
              >
                <div className="relative z-10 flex items-center gap-3 pr-7">
                  <div className="w-[30px] h-[30px] rounded-small bg-secondary flex items-center justify-center text-[10px] font-medium text-foreground shrink-0">
                    {res.id}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0 min-h-[15px]">
                      <span className="text-[8px] leading-5 font-semibold text-foreground truncate">
                        {res.guest.fullName}
                      </span>
                      <span className={`inline-flex min-w-[50px] w-auto max-w-[88px] min-h-[15px] items-center justify-center px-2 py-1 text-[8px] leading-none font-medium rounded-2xl border truncate whitespace-nowrap ${statusMeta.badge}`}>
                        {formatReservationStatus(res.status, tEnums)}
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center gap-2 text-[8px] leading-5 font-normal text-muted-foreground">
                      <span className="truncate">{res.room.number}</span>
                      <span className="w-1 h-1 rounded-full bg-border shrink-0" />
                      <span>{formatDisplayDate(res.checkIn)} - {formatDisplayDate(res.checkOut)}</span>
                    </div>

                    <div className="mt-2.5 flex items-center gap-2">
                      {res.status === 'CONFIRMED' && (
                        <button
                          onClick={(e) => { e.stopPropagation(); onCheckIn(res); }}
                          className="px-3 py-1 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-700/70 dark:hover:bg-emerald-900/80 font-semibold text-[8px] leading-none rounded-full inline-flex items-center justify-center gap-1 transition-colors border border-emerald-300 cursor-pointer shadow-xs"
                        >
                          <LogIn size={10} /> {tCheckIn('checkInButton')}
                        </button>
                      )}
                      {res.status === 'CHECKED_IN' && (
                        <button
                          onClick={(e) => { e.stopPropagation(); onCheckOut(res); }}
                          className="px-3 py-1 bg-purple-100 text-purple-800 hover:bg-purple-200 dark:bg-purple-950/70 dark:text-purple-300 dark:border-purple-700/70 dark:hover:bg-purple-900/80 font-semibold text-[8px] leading-none rounded-full inline-flex items-center justify-center gap-1 transition-colors border border-purple-300 cursor-pointer shadow-xs"
                        >
                          <LogOut size={10} /> {tCheckIn('checkOutButton')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <span className={`absolute left-[18px] right-[18px] bottom-[7px] h-[1.5px] rounded-full ${statusMeta.line}`} />
                <span className={`absolute left-[18px] bottom-[7px] h-[1.5px] w-[36%] rounded-full ${statusMeta.line}`} />
              </article>
            );
          })
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden lg:block flex-1 min-h-0 overflow-y-auto max-h-[calc(100vh-270px)] pr-1 scrollbar-hide relative">
        {isFetching && (
          <div className="absolute inset-0 bg-background/60 backdrop-blur-xs flex items-center justify-center z-20 transition-all duration-200">
            <div className="w-8 h-8 border-3 border-border border-t-primary rounded-full animate-spin" />
          </div>
        )}

        <table className="w-full text-left border-collapse table-fixed">
          <thead className="sticky top-0 bg-[#FAFAF9] dark:bg-secondary/70 backdrop-blur-xs z-10">
            <tr className="text-[13px] font-medium text-muted-foreground tracking-normal">
              <th className="py-3.5 px-4 w-[11%] font-medium">{tCheckIn('tableBookingId')}</th>
              <th className="py-3.5 px-4 w-[20%] font-medium">{tCheckIn('tableGuestName')}</th>
              <th className="py-3.5 px-4 w-[15%] font-medium">{tCheckIn('tableCreatedBy')}</th>
              <th className="py-3.5 px-4 w-[10%] font-medium">{tCheckIn('tableRooms')}</th>
              <th className="py-3.5 px-4 w-[12%] font-medium">{tCheckIn('tableCheckIn')}</th>
              <th className="py-3.5 px-4 w-[12%] font-medium">{tCheckIn('tableCheckOut')}</th>
              <th className="py-3.5 px-4 w-[15%] text-center font-medium">{tCheckIn('tableStatus')}</th>
              <th className="py-3.5 px-4 w-[14%] text-right font-medium">{tCheckIn('tableAction')}</th>
            </tr>
          </thead>

          <tbody className="text-sm font-normal text-foreground">
            {reservations.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-muted-foreground font-normal">
                  {tCheckIn('noReservations')}
                </td>
              </tr>
            ) : (
              reservations.map((res) => {
                const statusMeta = STATUS_STYLES[res.status] || STATUS_STYLES.NO_SHOW;
                return (
                  <tr
                    key={res.id}
                    className="hover:bg-secondary/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-normal text-foreground truncate">
                      {res.id}
                    </td>
                    <td className="py-3.5 px-4 text-foreground font-normal truncate">
                      {res.guest.fullName}
                    </td>
                    <td className="py-3.5 px-4 text-foreground font-normal truncate">
                      {res.createdBy ? `${res.createdBy.firstName} ${res.createdBy.lastName}` : tCheckIn('tableDirectBooking')}
                    </td>
                    <td className="py-3.5 px-4 text-foreground font-normal">
                      {res.room.number}
                    </td>
                    <td className="py-3.5 px-4 text-foreground font-normal whitespace-nowrap">
                      {formatDisplayDate(res.checkIn)}
                    </td>
                    <td className="py-3.5 px-4 text-foreground font-normal whitespace-nowrap">
                      {formatDisplayDate(res.checkOut)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex w-[110px] h-[24px] items-center justify-center px-3 py-0.5 text-xs font-semibold rounded-full border truncate text-center ${statusMeta.badge}`}>
                        {formatReservationStatus(res.status, tEnums)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {res.status === 'CONFIRMED' && (
                        <button
                          onClick={() => onCheckIn(res)}
                          className="px-3 py-1.5 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-700/70 dark:hover:bg-emerald-900/80 font-semibold text-xs rounded-full inline-flex items-center justify-center gap-1.5 transition-colors w-full max-w-[130px] border border-emerald-300 cursor-pointer whitespace-nowrap shadow-xs"
                        >
                          <LogIn size={14} /> {tCheckIn('checkInButton')}
                        </button>
                      )}
                      {res.status === 'CHECKED_IN' && (
                        <button
                          onClick={() => onCheckOut(res)}
                          className="px-3 py-1.5 bg-purple-100 text-purple-800 hover:bg-purple-200 dark:bg-purple-950/70 dark:text-purple-300 dark:border-purple-700/70 dark:hover:bg-purple-900/80 font-semibold text-xs rounded-full inline-flex items-center justify-center gap-1.5 transition-colors w-full max-w-[130px] border border-purple-300 cursor-pointer whitespace-nowrap shadow-xs"
                        >
                          <LogOut size={14} /> {tCheckIn('checkOutButton')}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="hidden lg:flex items-center justify-between pt-4 mt-auto shrink-0 border-t border-border/40">
        <span className="text-sm text-muted-foreground font-semibold">
          {total === 0 ? '0 - 0' : `${(page - 1) * limit + 1} - ${Math.min(page * limit, total)} / ${total}`}
        </span>

        <div className="flex items-center gap-2">
          <label htmlFor="records-limit" className="text-sm text-muted-foreground font-semibold">
            {tCommon('recordsPerPage')}
          </label>
          <Select value={String(limit)} onValueChange={(v) => onLimitChange(Number(v))}>
            <SelectTrigger id="records-limit" className="h-[34px] px-3.5 rounded-full border border-border bg-white dark:bg-card text-[15px] font-normal text-foreground focus:ring-2 focus:ring-primary/20">
              <SelectValue placeholder={String(limit)} />
            </SelectTrigger>
            <SelectContent className="rounded-md border border-border bg-popover text-popover-foreground shadow-md font-poppins">
              {[5, 10, 20, 50].map((v) => (
                <SelectItem key={v} value={String(v)} className="text-sm px-3.5 py-1.5 cursor-pointer">
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-stretch h-[34px] border border-border rounded-full overflow-hidden bg-white dark:bg-card shadow-2xs">
          <button
            disabled={page === 1}
            onClick={() => onPageChange(page - 1)}
            className="px-5 text-[15px] font-normal text-foreground hover:bg-secondary transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
          >
            {tCommon('previous')}
          </button>

          {getPaginationItems(page, totalPages).map((pageNum) => {
            const isCurrent = pageNum === page;
            return (
              <button
                key={pageNum}
                onClick={() => onPageChange(pageNum)}
                className={`min-w-[44px] flex items-center justify-center border-l border-border text-[16px] transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'text-foreground hover:bg-secondary font-normal bg-white dark:bg-card'
                }`}
              >
                {pageNum}
              </button>
            );
          })}

          <button
            disabled={page === totalPages || totalPages === 0}
            onClick={() => onPageChange(page + 1)}
            className="px-5 border-l border-border text-[15px] font-normal text-foreground hover:bg-secondary transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
          >
            {tCommon('next')}
          </button>
        </div>
      </div>
    </div>
  );
}

