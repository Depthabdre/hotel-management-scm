// frontend/src/components/dashboard/InvoiceSummaryPieChart.tsx
'use client';

import React from 'react';
import { Download } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useLocale, useTranslations } from 'next-intl';
import { formatCurrencyUnit } from '@/lib/i18n/formatters';

export interface InvoiceSummaryData {
  paid: number;
  partiallyPaid: number;
  unpaid: number;
  void?: number;
}

export interface InvoiceSummaryAmounts {
  paid: string | number;
  partiallyPaid: string | number;
  unpaid: string | number;
}

export interface InvoiceSummaryPieChartProps {
  summary?: InvoiceSummaryData;
  amounts?: InvoiceSummaryAmounts;
  totalAmount?: string | number;
  isLoading?: boolean;
  onExport?: () => void;
  className?: string;
}

export function InvoiceSummaryPieChart({
  summary,
  amounts,
  totalAmount,
  isLoading,
  onExport,
  className,
}: InvoiceSummaryPieChartProps) {
  const locale = useLocale();
  const t = useTranslations('Dashboard');
  const tEnums = useTranslations('Enums');

  const paidCount = summary?.paid ?? 0;
  const partiallyPaidCount = summary?.partiallyPaid ?? 0;
  const unpaidCount = summary?.unpaid ?? 0;
  const totalCount = paidCount + partiallyPaidCount + unpaidCount;

  const paidPct = totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 0;
  const partiallyPaidPct = totalCount > 0 ? Math.round((partiallyPaidCount / totalCount) * 100) : 0;
  const unpaidPct = totalCount > 0 ? Math.round((unpaidCount / totalCount) * 100) : 0;

  // Exact Figma Color Tokens (Identical for Donut slices & Legend dots in Light/Dark mode)
  // Paid: #BBF7D0 (Badge Available)
  // Partially Paid: #BFDBFE (Blue 200)
  // Unpaid: #D9F99D (Primary Lime)
  const COLOR_PAID = '#BBF7D0';
  const COLOR_PARTIALLY_PAID = '#BFDBFE';
  const COLOR_UNPAID = '#D9F99D';

  const chartData = [
    { name: tEnums('InvoiceStatus.PAID'), value: paidCount, color: COLOR_PAID },
    { name: t('partiallyPaid'), value: partiallyPaidCount, color: COLOR_PARTIALLY_PAID },
    { name: tEnums('InvoiceStatus.UNPAID'), value: unpaidCount, color: COLOR_UNPAID },
  ];

  const validSlices = chartData.filter((d) => d.value > 0);
  const pieData = validSlices.length > 0 ? validSlices : [{ name: 'None', value: 1, color: 'var(--empty-ring, #3a444c)' }];

  // Auto calculate total monetary amount if not explicitly passed
  const effectiveTotal =
    totalAmount !== undefined && totalAmount !== null
      ? totalAmount
      : amounts
      ? Number(amounts.paid || 0) + Number(amounts.partiallyPaid || 0) + Number(amounts.unpaid || 0)
      : undefined;

  // Compact stacked center money formatter to guarantee zero overflow inside the ring
  const formatCenterMoney = (rawVal?: string | number) => {
    const unit = formatCurrencyUnit(locale);
    if (rawVal === undefined || rawVal === null || rawVal === '') {
      if (totalCount > 0) {
        return { value: `${totalCount}`, unit: totalCount === 1 ? 'Invoice' : 'Invoices' };
      }
      return { value: '0', unit };
    }
    const num = Number(rawVal);
    if (isNaN(num)) return { value: String(rawVal), unit };

    if (num >= 1_000_000_000) {
      return { value: `${(num / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`, unit };
    }
    if (num >= 1_000_000) {
      return { value: `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`, unit };
    }
    if (num >= 10_000) {
      return { value: `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`, unit };
    }
    if (num >= 1_000) {
      return { value: num.toLocaleString(), unit };
    }
    return { value: `${num}`, unit };
  };

  const { value: centerValue, unit: centerUnit } = formatCenterMoney(effectiveTotal);
  const centerSubtitle = centerUnit.toLowerCase().includes('invoice') ? centerUnit : `${centerUnit} Total`;

  return (
    <Card
      className={cn(
        'bg-card rounded-[24px] border border-border/50 shadow-sm p-6 flex flex-col justify-between font-poppins min-w-0',
        className
      )}
    >
      {/* 1. Header with Title & Primary Download Action */}
      <div className="flex items-start justify-between gap-3 mb-1 shrink-0">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
            {t('invoiceSummary')}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5 font-normal">
            Invoice summary status.
          </p>
        </div>
        {onExport && (
          <button
            type="button"
            onClick={onExport}
            className="p-1.5 rounded-full text-primary hover:text-primary-hover hover:bg-primary/10 transition-colors cursor-pointer"
            aria-label="Download invoice summary data"
          >
            <Download size={16} strokeWidth={2.2} />
          </button>
        )}
      </div>

      {/* 2. Centered Donut Ring */}
      <div className="relative w-[170px] h-[170px] sm:w-[180px] sm:h-[180px] flex items-center justify-center mx-auto my-auto py-1 shrink-0">
        {isLoading ? (
          <div className="size-36 rounded-full border-4 border-muted animate-pulse" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={74}
                paddingAngle={0}
                dataKey="value"
                stroke="none"
                isAnimationActive={false}
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        )}

        {/* Center Overlay: Stacked Amount & Currency Label to guarantee zero overflow */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
          <span className="text-xl sm:text-2xl font-bold text-foreground leading-none tracking-tight">
            {centerValue}
          </span>
          <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mt-1">
            {centerSubtitle}
          </span>
        </div>
      </div>

      {/* 3. Status Breakdown in 3 Separate Full-Width Rows (100% Color Synchronized) */}
      <div className="w-full flex flex-col space-y-2.5 pt-3 pb-1 text-xs">
        {/* Paid */}
        <div className="flex items-center justify-between gap-3 w-full py-0.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: COLOR_PAID }} />
            <span className="text-xs text-muted-foreground font-medium truncate">{tEnums('InvoiceStatus.PAID')}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-foreground">{paidCount}</span>
            <span className="text-[11px] text-muted-foreground font-normal min-w-[32px] text-right">({paidPct}%)</span>
          </div>
        </div>

        {/* Partially Paid */}
        <div className="flex items-center justify-between gap-3 w-full py-0.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: COLOR_PARTIALLY_PAID }} />
            <span className="text-xs text-muted-foreground font-medium truncate">{t('partiallyPaid')}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-foreground">{partiallyPaidCount}</span>
            <span className="text-[11px] text-muted-foreground font-normal min-w-[32px] text-right">({partiallyPaidPct}%)</span>
          </div>
        </div>

        {/* Unpaid */}
        <div className="flex items-center justify-between gap-3 w-full py-0.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: COLOR_UNPAID }} />
            <span className="text-xs text-muted-foreground font-medium truncate">{tEnums('InvoiceStatus.UNPAID')}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-foreground">{unpaidCount}</span>
            <span className="text-[11px] text-muted-foreground font-normal min-w-[32px] text-right">({unpaidPct}%)</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
