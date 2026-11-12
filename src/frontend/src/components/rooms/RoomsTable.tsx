// frontend/src/components/rooms/RoomsTable.tsx
'use client';

import React from 'react';
import Image from 'next/image';
import { Room, RoomStatus } from '@/types/rooms';
import { FilePenLine, MoreHorizontal, Trash2, BedDouble } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslations, useLocale } from 'next-intl';
import { formatRoomStatus, formatRoomType, formatCurrency } from '@/lib/i18n/formatters';

export interface RoomsTableProps {
  rooms: Room[];
  page: number;
  limit: number;
  total: number;
  onPageChange: (newPage: number) => void;
  onLimitChange: (newLimit: number) => void;
  onEditClick: (room: Room) => void;
  onDeactivateClick: (id: number) => void;
}

export function RoomsTable({
  rooms,
  page,
  limit,
  total,
  onPageChange,
  onLimitChange,
  onEditClick,
  onDeactivateClick,
}: RoomsTableProps) {
  const [openMenuRoomId, setOpenMenuRoomId] = React.useState<number | null>(null);
  const locale = useLocale();
  const tRooms = useTranslations('Rooms');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');

  const totalPages = Math.ceil(total / limit) || 1;

  // Helper to generate exactly 3 pages (Previous, Current, Next)
  const getPaginationItems = (currentPage: number, lastPage: number) => {
    if (lastPage <= 3) return Array.from({ length: lastPage }, (_, i) => i + 1);
    if (currentPage === 1) return [1, 2, 3];
    if (currentPage === lastPage) return [lastPage - 2, lastPage - 1, lastPage];
    return [currentPage - 1, currentPage, currentPage + 1];
  };

  const getStatusMeta = (status: RoomStatus) => {
    switch (status) {
      case 'AVAILABLE':
        return {
          badge: 'bg-emerald-100 border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-700/60 dark:text-emerald-300',
          line: 'bg-emerald-400',
        };
      case 'MAINTENANCE':
        return {
          badge: 'bg-amber-100 border-amber-300 text-amber-800 dark:bg-amber-950/50 dark:border-amber-700/60 dark:text-amber-300',
          line: 'bg-amber-400',
        };
      case 'OCCUPIED':
        return {
          badge: 'bg-violet-100 border-violet-300 text-violet-800 dark:bg-purple-950/50 dark:border-purple-700/60 dark:text-purple-300',
          line: 'bg-violet-400',
        };
      case 'CLEANING':
        return {
          badge: 'bg-blue-100 border-blue-300 text-blue-800 dark:bg-blue-950/50 dark:border-blue-700/60 dark:text-blue-300',
          line: 'bg-blue-400',
        };
      default:
        return {
          badge: 'bg-rose-100 border-rose-300 text-rose-800 dark:bg-rose-950/50 dark:border-rose-700/60 dark:text-rose-300',
          line: 'bg-rose-400',
        };
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Mobile Card View */}
      <div className="lg:hidden flex flex-col gap-5 items-center">
        {rooms.length === 0 ? (
          <div className="py-14 text-center text-muted-foreground font-medium">
            {tRooms('noRoomsFound')}
          </div>
        ) : (
          rooms.map((room) => {
            const isMenuOpen = openMenuRoomId === room.id;
            const statusMeta = getStatusMeta(room.status);
            const rateStr = room.currentPrice || room.basePrice;

            return (
              <article
                key={room.id}
                className="relative w-full max-w-[337px] min-h-[63px] rounded-medium bg-card border border-border/50 shadow-sm px-[18px] py-[15px] overflow-visible"
              >
                <div className="relative z-10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] leading-5 font-semibold text-foreground">
                      {room.number}
                    </span>
                    <span
                      className={`inline-flex w-[96px] min-h-[18px] items-center justify-center px-2 py-0.5 text-[9px] leading-none font-medium rounded-2xl border text-center ${statusMeta.badge}`}
                    >
                      {formatRoomStatus(room.status, tEnums)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {rateStr && (
                      <span className="text-[11px] font-semibold text-foreground">
                        {formatCurrency(rateStr, locale)}
                      </span>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        setOpenMenuRoomId((current) =>
                          current === room.id ? null : room.id
                        )
                      }
                      className="w-5 h-5 text-muted-foreground hover:text-foreground hover:bg-transparent"
                      aria-label={`Actions for room ${room.number}`}
                    >
                      <MoreHorizontal className="w-5 h-5" />
                    </Button>
                  </div>
                </div>

                {isMenuOpen && (
                  <div
                    role="menu"
                    aria-label={`Actions for room ${room.number}`}
                    className="absolute right-4 top-10 z-20 flex w-28 flex-col rounded-xl border border-border bg-popover text-popover-foreground p-1 text-xs shadow-xl"
                  >
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setOpenMenuRoomId(null);
                        onEditClick(room);
                      }}
                      className="justify-between px-2 text-xs font-normal text-foreground hover:bg-secondary cursor-pointer"
                    >
                      {tCommon('edit')}
                      <FilePenLine size={13} />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setOpenMenuRoomId(null);
                        onDeactivateClick(room.id);
                      }}
                      className="justify-between px-2 text-xs font-normal text-destructive hover:bg-destructive/10 cursor-pointer"
                    >
                      {tCommon('delete')}
                      <Trash2 size={13} />
                    </Button>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Desktop Table View - Unboxed Borderless Layout Matching Billing & Figma */}
      <div className="hidden lg:block flex-1 min-h-0 overflow-y-auto max-h-[calc(100vh-270px)] pr-1 scrollbar-hide relative">
        <table className="w-full text-left border-collapse table-fixed">
          <thead className="sticky top-0 bg-[#FAFAF9] dark:bg-secondary/70 backdrop-blur-xs z-10">
            <tr className="text-[13px] font-medium text-muted-foreground tracking-normal">
              <th className="py-3.5 px-4 w-[20%] font-medium">{tRooms('roomNo')}</th>
              <th className="py-3.5 px-4 w-[18%] font-medium">{tRooms('roomType')}</th>
              <th className="py-3.5 px-4 w-[14%] font-medium">{tRooms('roomFloor')}</th>
              <th className="py-3.5 px-4 w-[18%] font-medium">{tRooms('roomPrice')}</th>
              <th className="py-3.5 px-4 w-[16%] text-center font-medium">{tCommon('status')}</th>
              <th className="py-3.5 px-4 w-[14%] text-center font-medium">{tCommon('actions')}</th>
            </tr>
          </thead>
          <tbody className="text-sm font-normal text-foreground">
            {rooms.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-sm text-muted-foreground font-normal">
                  {tRooms('noRoomsFound')}
                </td>
              </tr>
            ) : (
              rooms.map((room) => {
                const statusMeta = getStatusMeta(room.status);
                const roomCoverImage =
                  room.coverImage ||
                  (typeof room.type === 'object' && room.type !== null
                    ? room.type.coverImage || room.type.images?.[0]?.url
                    : null) ||
                  null;

                return (
                  <tr key={room.id} className="hover:bg-secondary/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        {roomCoverImage ? (
                          <div className="relative w-9 h-9 rounded-lg overflow-hidden bg-secondary border border-border/80 shrink-0">
                            <Image
                              src={roomCoverImage}
                              alt={`Room ${room.number}`}
                              fill
                              sizes="36px"
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-9 h-9 rounded-lg overflow-hidden bg-secondary/80 dark:bg-secondary/30 border border-border/80 shrink-0 flex items-center justify-center text-muted-foreground">
                            <BedDouble className="w-4 h-4 opacity-40 text-foreground" />
                          </div>
                        )}
                        <span className="text-sm font-normal text-foreground">
                          {room.number}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-sm font-normal text-foreground">
                      {formatRoomType(room.type, tEnums)}
                    </td>
                    <td className="py-3.5 px-4 text-sm font-normal text-foreground">
                      {`F-${room.floor || 1}`}
                    </td>
                    <td className="py-3.5 px-4 text-sm font-normal text-foreground">
                      {room.isSeasonalPricingApplied ? (
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground">
                            {formatCurrency(room.currentPrice || room.basePrice || '0', locale)}
                          </span>
                          {room.basePrice && room.currentPrice !== room.basePrice && (
                            <span className="text-[11px] line-through text-muted-foreground">
                              {formatCurrency(room.basePrice, locale)}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="font-medium text-foreground">
                          {room.basePrice ? formatCurrency(room.basePrice, locale) : '—'}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex min-w-[110px] h-[26px] items-center justify-center px-3 py-0.5 text-xs font-semibold rounded-full border text-center ${statusMeta.badge}`}
                      >
                        {formatRoomStatus(room.status, tEnums)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => onEditClick(room)}
                          className="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors cursor-pointer"
                          title={tRooms('editRoom')}
                        >
                          <FilePenLine size={16} strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeactivateClick(room.id)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                          title={tRooms('deleteRoom')}
                        >
                          <Trash2 size={16} strokeWidth={2} />
                        </button>
                      </div>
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
          {total === 0 ? '0 - 0 / 0' : `${(page - 1) * limit + 1} - ${Math.min(page * limit, total)} / ${total}`}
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