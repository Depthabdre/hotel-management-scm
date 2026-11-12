// frontend/src/components/audit/AuditTable.tsx
'use client';

import React from 'react';
import { AuditLogEntry } from '@/types/audit';
import { CircleUserRound } from 'lucide-react';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { useLocale, useTranslations } from 'next-intl';
import { formatAuditAction, formatAuditEntity, formatDateTime, formatRole } from '@/lib/i18n/formatters';

export interface AuditTableProps {
  logs: AuditLogEntry[];
  page: number;
  limit: number;
  total: number;
  onPageChange: (newPage: number) => void;
  onLimitChange: (newLimit: number) => void;
  isFetching?: boolean;
}

const ACTION_COLOR: Record<string, string> = {
  CREATE: 'text-emerald-700 dark:text-emerald-300 font-semibold',
  UPDATE: 'text-amber-700 dark:text-amber-300 font-semibold',
  STATUS_CHANGE: 'text-blue-700 dark:text-blue-300 font-semibold',
  DELETE: 'text-rose-700 dark:text-rose-300 font-semibold',
};

function formatAuditTimestamp(dateStr: string, locale: string = 'en') {
  return formatDateTime(dateStr, locale);
}

function formatId(id: number | string): string {
  const str = String(id);
  return str.length === 1 ? `0${str}` : str;
}

const PAGE_OPTIONS = [5, 10, 20, 50];

export function AuditTable({
  logs,
  page,
  limit,
  total,
  onPageChange,
  onLimitChange,
  isFetching = false,
}: AuditTableProps) {
  const locale = useLocale();
  const tAudit = useTranslations('Audit');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');

  const totalPages = Math.ceil(total / limit) || 1;

  const getPaginationItems = (currentPage: number, lastPage: number) => {
    if (lastPage <= 3) return Array.from({ length: lastPage }, (_, i) => i + 1);
    if (currentPage === 1) return [1, 2, 3];
    if (currentPage === lastPage) return [lastPage - 2, lastPage - 1, lastPage];
    return [currentPage - 1, currentPage, currentPage + 1];
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 font-poppins">
      {/* Mobile View */}
      <div className="lg:hidden flex flex-col gap-3">
        {logs.length === 0 ? (
          <div className="py-14 text-center text-muted-foreground font-medium font-poppins">
            {tAudit('noRecordsFound')}
          </div>
        ) : (
          logs.map((log) => {
            const actionColor = ACTION_COLOR[log.action] || 'text-foreground';
            const actionLabel = formatAuditAction(log.action, tEnums);
            const entityLabel = formatAuditEntity(log.entity, tEnums);

            return (
              <div
                key={log.id}
                className="w-full bg-card rounded-2xl p-4 border border-border shadow-xs flex flex-col gap-3 font-poppins"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground">{formatId(log.id)}</span>
                  <span className={`text-xs font-semibold ${actionColor}`}>
                    {actionLabel}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="w-[26px] h-[26px] rounded-full bg-secondary flex items-center justify-center shrink-0">
                    <CircleUserRound size={16} className="text-foreground" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-normal text-foreground">
                      {log.user ? `${log.user.firstName} ${log.user.lastName}` : tAudit('system')}
                    </span>
                    <span className="text-xs text-muted-foreground font-normal">
                      {log.user?.role ? formatRole(log.user.role, tEnums) : tAudit('system')}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs border-t border-border/50 pt-2.5">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase">{tAudit('entityLabel')}</span>
                    <span className="font-semibold text-foreground">{entityLabel}</span>
                    {log.entityId && <span className="text-muted-foreground text-[11px] ml-1">({log.entityId})</span>}
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase">{tAudit('timeLabel')}</span>
                    <span className="text-muted-foreground font-medium">{formatAuditTimestamp(log.createdAt, locale)}</span>
                  </div>
                </div>

                {log.summary && (
                  <div className="text-xs text-muted-foreground border-t border-border/50 pt-2">
                    <span>{log.summary}</span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden lg:block flex-1 min-h-0 overflow-y-auto max-h-[calc(100vh-270px)] pr-1 scrollbar-hide relative">
        <table className="w-full text-left border-collapse table-fixed font-poppins">
          <thead className="sticky top-0 bg-[#FAFAF9] dark:bg-secondary/70 backdrop-blur-xs z-10">
            <tr className="text-[13px] font-medium text-muted-foreground tracking-normal font-poppins">
              <th className="py-3.5 px-4 w-[10%] font-medium">{tAudit('colId')}</th>
              <th className="py-3.5 px-4 w-[24%] font-medium">{tAudit('colUser')}</th>
              <th className="py-3.5 px-4 w-[18%] font-medium">{tAudit('colEntity')}</th>
              <th className="py-3.5 px-4 w-[14%] font-medium">{tAudit('colEntityId')}</th>
              <th className="py-3.5 px-4 w-[18%] font-medium">{tAudit('colAction')}</th>
              <th className="py-3.5 px-4 w-[16%] font-medium">{tAudit('colTimestamp')}</th>
            </tr>
          </thead>
          <tbody className="text-sm font-normal text-foreground font-poppins">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-16 text-center text-muted-foreground font-normal">
                  {isFetching ? tAudit('loadingRecords') : tAudit('noEntriesFound')}
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const actionColor = ACTION_COLOR[log.action] || 'text-foreground';
                const actionLabel = formatAuditAction(log.action, tEnums);
                const entityLabel = formatAuditEntity(log.entity, tEnums);

                return (
                  <tr key={log.id} className="hover:bg-secondary/40 transition-colors">
                    <td className="py-4 px-4 font-normal text-foreground text-sm">
                      {formatId(log.id)}
                    </td>

                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-[26px] h-[26px] rounded-full bg-secondary flex items-center justify-center shrink-0">
                          <CircleUserRound size={16} className="text-foreground" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-foreground font-normal text-sm truncate leading-tight">
                            {log.user ? `${log.user.firstName} ${log.user.lastName}` : tAudit('system')}
                          </span>
                          <span className="text-[12px] text-muted-foreground font-normal leading-tight">
                            {log.user?.role ? formatRole(log.user.role, tEnums) : tAudit('system')}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 font-normal text-foreground text-sm">
                      {entityLabel}
                    </td>

                    <td className="py-4 px-4 text-foreground font-normal text-sm">
                      {log.entityId ?? '—'}
                    </td>

                    <td className="py-4 px-4">
                      <div className="flex flex-col justify-center">
                        <span className={`text-sm font-normal ${actionColor} leading-tight`}>
                          {actionLabel}
                        </span>
                        {log.summary && (
                          <span className="text-[12px] text-muted-foreground mt-0.5 leading-none truncate max-w-[280px]" title={log.summary}>
                            {log.summary}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-4 text-muted-foreground font-normal text-sm whitespace-nowrap">
                      {formatAuditTimestamp(log.createdAt, locale)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="hidden lg:flex items-center justify-between pt-4 shrink-0 mt-auto border-t border-border/40 font-poppins">
        <span className="text-sm text-muted-foreground font-semibold">
          {logs.length === 0
            ? '0 - 0 / 0'
            : `${(page - 1) * limit + 1} - ${Math.min(page * limit, total)} / ${total}`}
        </span>

        <div className="flex items-center gap-2">
          <label htmlFor="audit-limit" className="text-sm text-muted-foreground font-semibold">
            {tCommon('recordsPerPage')}
          </label>
          <Select
            value={String(limit)}
            onValueChange={(v) => {
              onLimitChange(Number(v));
              onPageChange(1);
            }}
          >
            <SelectTrigger id="audit-limit" className="h-[34px] px-3.5 rounded-full border border-border bg-white dark:bg-card text-[15px] font-normal text-foreground focus:ring-2 focus:ring-primary/20 font-poppins">
              <SelectValue placeholder={String(limit)} />
            </SelectTrigger>
            <SelectContent className="rounded-md border border-border bg-popover text-popover-foreground shadow-md font-poppins">
              {PAGE_OPTIONS.map((v) => (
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
            onClick={() => onPageChange(Math.max(1, page - 1))}
            className="px-5 text-[15px] font-normal text-foreground hover:bg-secondary transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer font-poppins"
          >
            {tCommon('previous')}
          </button>

          {getPaginationItems(page, totalPages).map((pageNum) => {
            const isCurrent = pageNum === page;
            return (
              <button
                key={pageNum}
                onClick={() => onPageChange(pageNum)}
                className={`min-w-[44px] flex items-center justify-center border-l border-border text-[16px] transition-colors cursor-pointer font-poppins ${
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
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            className="px-5 border-l border-border text-[15px] font-normal text-foreground hover:bg-secondary transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer font-poppins"
          >
            {tCommon('next')}
          </button>
        </div>
      </div>
    </div>
  );
}
