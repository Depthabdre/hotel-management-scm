'use client';

import React from 'react';
import { Invoice, InvoiceStatus } from '@/types/invoices';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { useLocale, useTranslations } from 'next-intl';
import { formatCurrency, formatDateTime, formatInvoiceStatus } from '@/lib/i18n/formatters';

export interface IssuedInvoicesTableProps {
  invoices: Invoice[];
  page: number;
  limit: number;
  total: number;
  onPageChange: (newPage: number) => void;
  onLimitChange: (newLimit: number) => void;
  onViewDetail: (invoice: Invoice) => void;
}

export function IssuedInvoicesTable({
  invoices,
  page,
  limit,
  total,
  onPageChange,
  onLimitChange,
  onViewDetail,
}: IssuedInvoicesTableProps) {
  const locale = useLocale();
  const tBilling = useTranslations('Billing');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');

  const totalPages = Math.ceil(total / limit) || 1;

  const getPaginationItems = (currentPage: number, lastPage: number) => {
    if (lastPage <= 3) return Array.from({ length: lastPage }, (_, i) => i + 1);
    if (currentPage === 1) return [1, 2, 3];
    if (currentPage === lastPage) return [lastPage - 2, lastPage - 1, lastPage];
    return [currentPage - 1, currentPage, currentPage + 1];
  };

  const getStatusBadgeClasses = (status: InvoiceStatus) => {
    switch (status) {
      case 'PAID':
        return 'bg-[#bbf7d0] text-[#171717] border-[#4ade80] dark:bg-emerald-950/60 dark:border-emerald-700/60 dark:text-emerald-300';
      case 'PARTIALLY_PAID':
        return 'bg-[#bfdbfe] text-[#171717] border-[#60a5fa] dark:bg-blue-950/60 dark:border-blue-700/60 dark:text-blue-300';
      case 'VOID':
        return 'bg-[#fecaca] text-[#171717] border-[#f87171] dark:bg-rose-950/60 dark:border-rose-700/60 dark:text-rose-300';
      case 'ISSUED':
      default:
        return 'bg-[#fef08a] text-[#171717] border-[#facc15] dark:bg-amber-950/60 dark:border-amber-700/60 dark:text-amber-300';
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden font-poppins">
      <div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <table className="w-full text-left border-collapse min-w-[900px] table-fixed font-poppins">
          <thead className="sticky top-0 bg-[#FAFAF9] dark:bg-secondary/70 backdrop-blur-xs z-10">
            <tr className="text-[13px] font-medium text-muted-foreground tracking-normal font-poppins">
              <th className="py-3.5 px-4 w-[18%] font-medium">{tBilling('colInvoices')}</th>
              <th className="py-3.5 px-4 w-[22%] font-medium">{tBilling('colGuestName')}</th>
              <th className="py-3.5 px-4 w-[18%] font-medium">{tBilling('colIssuedDate')}</th>
              <th className="py-3.5 px-4 w-[14%] font-medium">{tBilling('colTotal')}</th>
              <th className="py-3.5 px-4 w-[12%] font-medium">{tBilling('colDue')}</th>
              <th className="py-3.5 px-4 w-[16%] text-center font-medium">{tBilling('colStatus')}</th>
              <th className="py-3.5 px-4 text-center w-[140px] font-medium">{tBilling('colAction')}</th>
            </tr>
          </thead>

          <tbody className="text-[14px] font-normal text-foreground font-poppins">
            {invoices.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-muted-foreground font-normal">
                  {tBilling('noInvoicesFound')}
                </td>
              </tr>
            ) : (
              invoices.map((invoice) => {
                return (
                  <tr
                    key={invoice.id}
                    className="hover:bg-secondary/40 transition-colors group"
                  >
                    <td className="py-4 px-4 font-normal text-foreground truncate">{invoice.number}</td>
                    <td className="py-4 px-4 font-normal truncate text-foreground" title={invoice.billedTo}>{invoice.billedTo}</td>
                    <td className="py-4 px-4 whitespace-nowrap text-foreground font-normal">{formatDateTime(invoice.issuedAt, locale)}</td>
                    <td className="py-4 px-4 whitespace-nowrap text-foreground font-normal">{formatCurrency(invoice.total, locale)}</td>
                    <td className="py-4 px-4 whitespace-nowrap text-destructive font-normal">{formatCurrency(invoice.balance, locale)}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center justify-center w-[120px] py-[4px] text-[13px] leading-5 font-normal rounded-[16px] border ${getStatusBadgeClasses(
                          invoice.status
                        )}`}
                      >
                        {formatInvoiceStatus(invoice.status, tEnums)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <Button
                        onClick={() => onViewDetail(invoice)}
                        className="h-[36px] px-5 bg-primary text-primary-foreground text-[13px] font-semibold hover:bg-primary-hover transition-all active:scale-95 cursor-pointer rounded-full shadow-xs font-poppins"
                      >
                        {tBilling('viewDetail')}
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="shrink-0 pt-4 mt-auto border-t border-border/30 flex flex-wrap items-center justify-between gap-3 w-full font-poppins">
        <span className="text-sm text-muted-foreground font-semibold">
          {total === 0 ? '0 - 0' : `${(page - 1) * limit + 1} - ${Math.min(page * limit, total)} / ${total}`}
        </span>

        <div className="flex items-center gap-2">
          <label htmlFor="records-limit" className="text-sm text-muted-foreground font-semibold">
            {tCommon('recordsPerPage')}
          </label>
          <Select value={String(limit)} onValueChange={(v) => onLimitChange(Number(v))}>
            <SelectTrigger id="records-limit" className="h-[34px] px-3.5 rounded-full border border-border bg-white dark:bg-card text-[15px] font-normal text-foreground focus:ring-2 focus:ring-primary/20 font-poppins">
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
            onClick={() => onPageChange(page + 1)}
            className="px-5 border-l border-border text-[15px] font-normal text-foreground hover:bg-secondary transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer font-poppins"
          >
            {tCommon('next')}
          </button>
        </div>
      </div>
    </div>
  );
}
