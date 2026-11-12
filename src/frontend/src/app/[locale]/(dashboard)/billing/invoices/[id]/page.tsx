'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInvoiceDetailQuery } from '@/hooks/invoices/useInvoices';
import { InvoiceDocument } from '@/components/billing/InvoiceDocument';
import { RecordPaymentForm } from '@/components/billing/RecordPaymentForm';
import { InvoiceStatus } from '@/types/invoices';
import { useTranslations } from 'next-intl';
import { formatInvoiceStatus } from '@/lib/i18n/formatters';

export default function InvoiceDetailPage() {
  const tBilling = useTranslations('Billing');
  const tEnums = useTranslations('Enums');
  const tCommon = useTranslations('Common');
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);

  const { data, isPending, isError } = useInvoiceDetailQuery(id, !isNaN(id));

  if (isPending) {
    return <div className="p-8 text-center text-muted-foreground font-poppins">{tBilling('loadingInvoices')}</div>;
  }

  if (isError || !data?.data) {
    return (
      <div className="p-8 text-center text-destructive font-poppins">
        <p>{tBilling('failedToLoadInvoices')}</p>
        <Button variant="ghost" onClick={() => router.back()} className="mt-4 font-poppins">{tCommon('back') || 'Go Back'}</Button>
      </div>
    );
  }

  const invoice = data.data;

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
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-y-auto overflow-x-hidden no-scrollbar font-poppins">
      {/* Top Header */}
      <div className="px-1 sm:px-2 pt-0 pb-2 shrink-0">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-2.5">
            <ArrowLeft
              size={20}
              className="text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
              onClick={() => router.back()}
            />
            <div className="flex items-center gap-3">
              <h1 className="text-[22px] font-semibold text-foreground leading-tight">
                {tBilling('invoiceHeader', { number: invoice.number })}
              </h1>
              <span
                className={`inline-flex items-center justify-center px-[10px] py-[2px] text-[12px] font-medium rounded-full border ${getStatusBadgeClasses(
                  invoice.status
                )}`}
              >
                {formatInvoiceStatus(invoice.status, tEnums)}
              </span>
            </div>
          </div>
        </div>
        <p className="text-[14px] text-muted-foreground pl-7">
          {tBilling('billedToWithReservation', {
            name: invoice.guest?.fullName || invoice.billedTo,
            reservationId: invoice.reservationId,
          })}
        </p>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-col xl:flex-row flex-1 px-1 md:px-2 pt-1 pb-6 xl:pb-1 gap-4 md:gap-6 xl:gap-8">
        {/* Left Column: Invoice Document */}
        <div className="w-full xl:flex-1 xl:max-w-[48rem] 2xl:max-w-[52rem] flex justify-center xl:h-full xl:min-h-0">
          <InvoiceDocument invoice={invoice} />
        </div>

        {/* Right Column: Payment Form */}
        <div className="w-full xl:w-[22rem] 2xl:w-[25rem] shrink-0 xl:h-full xl:min-h-0 xl:overflow-y-auto no-scrollbar">
          <RecordPaymentForm invoice={invoice} />
        </div>
      </div>
    </div>
  );
}
