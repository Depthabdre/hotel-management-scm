// frontend/src/components/reservations/ReservationsTable.tsx
'use client';

import React from 'react';
import { Reservation, ReservationStatus } from '@/types/reservations';
import { useTranslations, useLocale } from 'next-intl';
import { formatReservationStatus, formatCurrency, formatDate } from '@/lib/i18n/formatters';

export interface ReservationsTableProps {
  reservations: Reservation[];
  page: number;
  limit: number;
  total: number;
  onPageChange: (newPage: number) => void;
  onLimitChange: (newLimit: number) => void;
  onRowClick: (id: number) => void;
  onGuestClick: (guestId: number) => void;
  isFetching?: boolean;
}

const STATUS_STYLES: Record<
  ReservationStatus,
  { badge: string; line: string }
> = {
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

export function ReservationsTable({
  reservations,
  page,
  limit,
  total,
  onPageChange,
  onLimitChange,
  onRowClick,
  onGuestClick,
  isFetching = false,
}: ReservationsTableProps) {
  const locale = useLocale();
  const tReservations = useTranslations('Reservations');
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
    <div className="flex flex-col flex-1 min-h-0">
      {/* Mobile View - Original Design Restored */}
      <div className="lg:hidden flex flex-col gap-5 items-center">
        {reservations.length === 0 ? (
          <div className="py-14 text-center text-muted-foreground font-medium">
            {tReservations('noReservationsFound')}
          </div>
        ) : (
          reservations.map((res) => {
            const statusMeta = STATUS_STYLES[res.status] || STATUS_STYLES.NO_SHOW;
            return (
              <article
                key={res.id}
                className="relative w-full max-w-[337px] min-h-[63px] rounded-medium bg-card border border-border/50 shadow-sm px-[18px] py-[15px] overflow-visible cursor-pointer"
                onClick={() => onRowClick(res.id)}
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
                      <span className={`inline-flex min-w-[50px] w-auto max-w-[88px] min-h-[15px] items-center justify-center px-2 py-1 text-[8px] leading-none font-medium rounded-2xl border capitalize whitespace-nowrap ${statusMeta.badge}`}>
                        {formatReservationStatus(res.status, tEnums)}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center gap-2 text-[8px] leading-5 font-normal text-muted-foreground">
                      <span className="truncate">{res.room.number}</span>
                      <span className="w-1 h-1 rounded-full bg-border shrink-0" />
                      <span>{formatDisplayDate(res.checkIn)} - {formatDisplayDate(res.checkOut)}</span>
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

      {/* Desktop Table View - Unboxed Borderless Layout Matching Billing */}
      <div className="hidden lg:block flex-1 min-h-0 overflow-y-auto max-h-[calc(100vh-270px)] pr-1 scrollbar-hide relative">
        {isFetching && (
          <div className="absolute inset-0 bg-background/60 backdrop-blur-xs flex items-center justify-center z-20 transition-all duration-200">
            <div className="w-8 h-8 border-3 border-border border-t-primary rounded-full animate-spin" />
          </div>
        )}

        <table className="w-full text-left border-collapse table-fixed">
          <thead className="sticky top-0 bg-[#FAFAF9] dark:bg-secondary/70 backdrop-blur-xs z-10">
            <tr className="text-[13px] font-medium text-muted-foreground tracking-normal">
              <th className="py-3.5 px-4 w-[12%] font-medium">{tReservations('bookingId')}</th>
              <th className="py-3.5 px-4 w-[20%] font-medium">{tReservations('guestName')}</th>
              <th className="py-3.5 px-4 w-[15%] font-medium">{tReservations('createdBy')}</th>
              <th className="py-3.5 px-4 w-[10%] font-medium">{tReservations('rooms')}</th>
              <th className="py-3.5 px-4 w-[12%] font-medium">{tReservations('checkIn')}</th>
              <th className="py-3.5 px-4 w-[12%] font-medium">{tReservations('checkOut')}</th>
              <th className="py-3.5 px-4 w-[15%] text-center font-medium">{tReservations('status')}</th>
              <th className="py-3.5 px-4 w-[14%] text-right font-medium">{tReservations('total')}</th>
            </tr>
          </thead>

          <tbody className="text-sm font-normal text-foreground">
            {reservations.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-muted-foreground font-normal">
                  {tReservations('noReservationsFound')}
                </td>
              </tr>
            ) : (
              reservations.map((res) => {
                const statusMeta = STATUS_STYLES[res.status] || STATUS_STYLES.NO_SHOW;
                return (
                  <tr
                    key={res.id}
                    className="hover:bg-secondary/40 transition-colors cursor-pointer"
                    onClick={() => onRowClick(res.id)}
                  >
                    <td className="py-4 px-4 font-normal text-foreground whitespace-nowrap">
                      BI00{res.id}
                    </td>
                    <td
                      className="py-4 px-4 text-foreground font-normal truncate hover:underline"
                      title={res.guest.fullName}
                      onClick={(e) => {
                        e.stopPropagation();
                        onGuestClick(res.guestId);
                      }}
                    >
                      {res.guest.fullName}
                    </td>
                    <td className="py-4 px-4 text-foreground font-normal truncate" title={res.createdBy?.firstName}>
                      {res.createdBy ? `${res.createdBy.firstName}` : tReservations('direct')}
                    </td>
                    <td className="py-4 px-4 text-foreground font-normal">
                      {res.room.number}
                    </td>
                    <td className="py-4 px-4 text-foreground font-normal whitespace-nowrap">
                      {formatDisplayDate(res.checkIn)}
                    </td>
                    <td className="py-4 px-4 text-foreground font-normal whitespace-nowrap">
                      {formatDisplayDate(res.checkOut)}
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span
                        className={`inline-flex items-center justify-center w-[136px] h-[28px] py-[4px] px-[8px] text-[12px] font-semibold rounded-[16px] border-[1.5px] capitalize text-center ${statusMeta.badge}`}
                      >
                        {formatReservationStatus(res.status, tEnums)}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right font-normal text-foreground">
                      {formatCurrency(res.totalAmount, locale)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="hidden lg:flex items-center justify-between pt-4 mt-auto shrink-0">
        <span className="text-sm text-muted-foreground font-semibold">
          {total === 0 ? '0 - 0' : `${(page - 1) * limit + 1} - ${Math.min(page * limit, total)} / ${total}`}
        </span>

        <div className="flex items-center gap-2">
          <label htmlFor="records-limit" className="text-sm text-muted-foreground font-semibold">
            {tCommon('recordsPerPage')}
          </label>
          <select
            id="records-limit"
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="appearance-none bg-white dark:bg-card border border-border px-6 h-[34px] text-[15px] text-foreground font-normal rounded-full cursor-pointer outline-none focus:border-primary hover:border-border transition-all text-center"
            style={{ background: "url('data:image/svg+xml,%3csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2714%27 height=%2714%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2371717a%27 stroke-width=%272.5%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3e%3cpath d=%27m6 9 6 6 6-6%27/%3e%3c/svg%3e') no-repeat right 10px center", backgroundSize: "14px" }}
          >
            {[5, 10, 20, 50].map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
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

