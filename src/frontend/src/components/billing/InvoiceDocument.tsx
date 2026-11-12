import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Invoice } from '@/types/invoices';
import { Button } from '@/components/ui/button';
import { Download, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { useDownloadInvoicePdf, useVoidInvoiceMutation } from '@/hooks/invoices/useInvoices';
import { useToastStore } from '@/store/toast.store';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useLocale, useTranslations } from 'next-intl';
import { formatApiError, formatCategory, formatCurrency, formatDateTime, formatPaymentMethod } from '@/lib/i18n/formatters';

export interface InvoiceDocumentProps {
  invoice: Invoice;
}

export function InvoiceDocument({ invoice }: InvoiceDocumentProps) {
  const locale = useLocale();
  const tBilling = useTranslations('Billing');
  const tEnums = useTranslations('Enums');
  const tToasts = useTranslations('Toasts');
  const [showPayments, setShowPayments] = useState(false);
  const router = useRouter();
  const addToast = useToastStore((state) => state.addToast);
  const downloadPdf = useDownloadInvoicePdf();
  const voidInvoice = useVoidInvoiceMutation();

  const handleDownload = () => {
    downloadPdf.mutate(invoice.id, {
      onSuccess: () => {
        addToast(tToasts('invoicePdfOpened'), 'success');
      },
      onError: (err: unknown) => {
        const message = formatApiError(err, locale);
        addToast(message, 'error');
      },
    });
  };

  const handleVoid = () => {
    voidInvoice.mutate(invoice.id, {
      onSuccess: () => {
        addToast(tToasts('invoiceDeleted'), 'success');
        router.push('/billing');
      },
      onError: (err: unknown) => {
        const message = formatApiError(err, locale);
        addToast(message, 'error');
      },
    });
  };

  const isVoided = invoice.status === 'VOID';

  return (
    <div className="w-full flex flex-col gap-2.5 sm:gap-3 font-poppins">
      {/* Invoice Card - fills viewport height on xl */}
      <div className="bg-card text-card-foreground rounded-2xl sm:rounded-3xl shadow-sm border border-border p-4 sm:p-5 md:p-6 pb-3 sm:pb-4 w-full flex flex-col flex-1 min-h-[22rem] relative overflow-hidden">
        {/* Watermark for Voided Invoices */}
        {isVoided && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10">
            <span className="text-[120px] font-bold text-destructive rotate-[-45deg] uppercase tracking-widest">
              {tBilling('voidWatermark')}
            </span>
          </div>
        )}

        {/* Top Section */}
        <div className="shrink-0 flex justify-between items-center mb-4">
          <div className="relative size-12">
            <Image src="/images/Theme/newLogo.png" alt="Hotel Logo" fill className="object-contain" />
          </div>
          <h1 className="text-lg font-medium text-foreground tracking-tight">{tBilling('title')}</h1>
        </div>

        {/* Info Section */}
        <div className="shrink-0 flex flex-col sm:flex-row justify-between items-start mb-6 gap-6">
          <div className="flex-1">
            <h3 className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">
              {tBilling('invoiceTo')}
            </h3>
            <p className="text-sm font-medium text-foreground">{invoice.guest?.fullName || invoice.billedTo}</p>
          </div>
          <div className="flex items-start gap-16 text-left">
            <div>
              <h3 className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">
                {tBilling('invoiceNumber')}
              </h3>
              <p className="text-sm font-medium text-foreground">{invoice.number}</p>
            </div>
            <div>
              <h3 className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">
                {tBilling('dateLabel')}
              </h3>
              <p className="text-[13px] font-medium text-foreground">
                {formatDateTime(invoice.issuedAt, locale)}
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Table Area */}
        <div className="flex-1 min-h-0 overflow-auto w-full no-scrollbar rounded-xl border border-border mb-2">
          <table className="w-full text-left min-w-[500px] border-collapse font-poppins">
            <thead className="text-muted-foreground text-sm sticky top-0 bg-secondary/70 backdrop-blur-xs z-10 shadow-[0_1px_0_var(--border)]">
              <tr>
                <th className="font-medium py-4 pl-6 pr-4 text-left w-1/4">{tBilling('colCategory')}</th>
                <th className="font-medium py-4 pl-4 pr-4 text-left w-1/2">{tBilling('colDescription')}</th>
                <th className="font-medium py-4 pl-4 pr-6 text-left w-1/4">{tBilling('colTotal')}</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-muted-foreground pl-6 pr-6">
                    {tBilling('noItems')}
                  </td>
                </tr>
              ) : (
                invoice.items.map((item, index) => (
                  <tr key={item.id || index} className="border-b border-border/50 font-normal text-[14px] leading-[20px] text-foreground">
                    <td className="py-4 pl-6 pr-4 text-left">{formatCategory(item.category, tEnums)}</td>
                    <td className="py-4 pl-4 pr-4 text-left">{item.description}</td>
                    <td className="py-4 pl-4 pr-6 text-left">{formatCurrency(item.amount, locale)}</td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr>
                <td className="bg-secondary/40 py-4 pl-6 pr-4 border-none border-t border-border"></td>
                <td className="bg-secondary/40 py-4 pl-4 pr-4 font-normal text-[14px] leading-[20px] text-right align-top border-none border-t border-border">
                  <div className="text-foreground whitespace-nowrap">{tBilling('subtotal')}</div>
                  <div className="mt-[20px] text-foreground whitespace-nowrap">{tBilling('serviceCharge')}</div>
                  <div className="mt-[20px] text-foreground whitespace-nowrap">{tBilling('taxVat')}</div>
                  <div className="mt-[20px] pt-1 text-foreground whitespace-nowrap font-medium">{tBilling('total')}</div>
                </td>
                <td className="bg-secondary/40 py-4 pl-4 pr-6 font-normal text-[14px] leading-[20px] text-left align-top border-none border-t border-border">
                  <div className="whitespace-nowrap text-foreground">{formatCurrency(invoice.subtotal, locale)}</div>
                  <div className="mt-[20px] whitespace-nowrap text-foreground">{formatCurrency(invoice.serviceCharge, locale)}</div>
                  <div className="mt-[20px] whitespace-nowrap text-foreground">{formatCurrency(invoice.vat, locale)}</div>
                  <div className="mt-[20px] pt-1 whitespace-nowrap font-semibold text-primary">{formatCurrency(invoice.total, locale)}</div>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Action Buttons - always visible at bottom of card */}
        <div className="shrink-0 flex flex-col sm:flex-row items-center sm:justify-end gap-2.5 sm:gap-3 pt-2">
          {invoice.status !== 'VOID' && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  className="w-full sm:w-auto h-[40px] px-6 bg-destructive text-destructive-foreground hover:bg-destructive/90 font-medium rounded-full shadow-sm cursor-pointer font-poppins"
                  disabled={voidInvoice.isPending || invoice.status === 'PAID' || (invoice.payments?.length ?? 0) > 0}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  {voidInvoice.isPending ? tBilling('deleting') : tBilling('deleteInvoice')}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="font-poppins">
                <AlertDialogHeader>
                  <AlertDialogTitle>{tBilling('confirmDeleteTitle')}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {tBilling('confirmDeleteDesc')}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{tBilling('cancel')}</AlertDialogCancel>
                  <AlertDialogAction onClick={handleVoid} className="bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer">
                    {tBilling('delete')}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          <Button
            className="w-full sm:w-auto h-[40px] px-6 bg-primary text-primary-foreground hover:bg-primary-hover transition-colors font-medium rounded-full shadow-sm cursor-pointer font-poppins"
            onClick={handleDownload}
            disabled={downloadPdf.isPending}
          >
            <Download className="w-4 h-4 mr-2" />
            {downloadPdf.isPending ? tBilling('downloadingPdf') : tBilling('downloadPdf')}
          </Button>
        </div>
      </div>

      {/* Payment History - togglable, scrollable */}
      <div className="w-full bg-card rounded-2xl border border-border p-4 shadow-sm font-poppins">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowPayments((prev) => !prev)}
              className="flex items-center justify-center w-5 h-5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              {showPayments ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <h3 className="text-sm font-semibold text-foreground">{tBilling('paymentHistory')}</h3>
          </div>
          <span className="text-xs text-muted-foreground font-medium">
            {tBilling('totalPaid')}: <span className="font-semibold text-foreground">{formatCurrency(invoice.amountPaid, locale)}</span> • {tBilling('remaining')}: <span className="font-semibold text-foreground">{formatCurrency(invoice.balance, locale)}</span>
          </span>
        </div>

        {showPayments && (
          <div className="max-h-[17rem] overflow-y-auto font-poppins">
            {/* Desktop Table View */}
            <div className="hidden md:block w-full rounded-xl border border-border">
              <table className="w-full text-left border-collapse font-poppins">
                <thead className="text-muted-foreground text-[13px] font-medium bg-secondary/70 tracking-normal border-b border-border sticky top-0 z-10">
                  <tr>
                    <th className="py-2.5 px-4 text-left font-medium">{tBilling('colMethod')}</th>
                    <th className="py-2.5 px-4 text-left font-medium">{tBilling('colReference')}</th>
                    <th className="py-2.5 px-4 text-left font-medium">{tBilling('dateLabel')}</th>
                    <th className="py-2.5 px-4 text-left font-medium">{tBilling('colAmount')}</th>
                    <th className="py-2.5 px-4 text-right font-medium">{tBilling('colStatus')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-xs font-normal text-foreground font-poppins">
                  {!invoice.payments || invoice.payments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-muted-foreground font-normal">
                        {tBilling('noPaymentsRecorded')}
                      </td>
                    </tr>
                  ) : (
                    invoice.payments.map((p) => (
                      <tr key={p.id} className="hover:bg-secondary/40 transition-colors">
                        <td className="py-3 px-4 font-normal text-foreground">{formatPaymentMethod(p.method, tEnums)}</td>
                        <td className="py-3 px-4 font-normal text-foreground">{p.reference || '-'}</td>
                        <td className="py-3 px-4 font-normal text-foreground text-[11px]">{formatDateTime(p.createdAt, locale)}</td>
                        <td className="py-3 px-4 font-normal text-foreground">{formatCurrency(p.amount, locale)}</td>
                        <td className="py-3 px-4 text-right">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-normal bg-badge-success-bg text-foreground border border-border-success">
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden w-full space-y-2.5 font-poppins">
              {!invoice.payments || invoice.payments.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  {tBilling('noPaymentsRecorded')}
                </div>
              ) : (
                invoice.payments.map((p) => (
                  <div key={p.id} className="border border-border rounded-xl p-3 bg-secondary/30 space-y-1.5 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-foreground">{formatPaymentMethod(p.method, tEnums)}</span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-badge-success-bg text-foreground border border-border-success">
                        {p.status}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{tBilling('colAmount')}</span>
                      <span className="font-semibold text-foreground">{formatCurrency(p.amount, locale)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{tBilling('colReference')}</span>
                      <span className="text-foreground">{p.reference || '-'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{tBilling('dateLabel')}</span>
                      <span className="text-muted-foreground">{formatDateTime(p.createdAt, locale)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
