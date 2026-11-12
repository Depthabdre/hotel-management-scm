// frontend/src/components/checkin/CheckOutDetailView.tsx
'use client';

import React, { useState } from 'react';
import { Reservation } from '@/types/reservations';
import { Button } from '@/components/ui/button';
import {
  useCheckoutSummaryQuery,
  useFolioQuery,
  useFinalizeCheckoutMutation,
} from '@/hooks/reservations/useReservations';
import { reservationsApi } from '@/lib/api/reservations.api';
import { invoicesApi } from '@/lib/api/invoices.api';
import { differenceInCalendarDays } from 'date-fns';
import { useToastStore } from '@/store/toast.store';
import { PaymentMethod } from '@/types/invoices';
import { ActionSuccessCard } from '@/components/ui/ActionSuccessCard';
import { PaymentMethodModal } from './PaymentMethodModal';
import { ArrowLeft, Phone, Mail, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { formatCurrency, formatDate } from '@/lib/i18n/formatters';
import { cn } from '@/lib/utils';

interface CheckOutDetailViewProps {
  reservation: Reservation;
  onClose: () => void;
  onViewFolioSummary: () => void;
}

export function CheckOutDetailView({
  reservation,
  onClose,
  onViewFolioSummary,
}: CheckOutDetailViewProps) {
  const locale = useLocale();
  const tCheckIn = useTranslations('CheckIn');

  const addToast = useToastStore((state) => state.addToast);
  const finalizeCheckoutMutation = useFinalizeCheckoutMutation();

  const {
    data: summaryResponse,
    isLoading: isSummaryLoading,
    refetch: refetchSummary,
  } = useCheckoutSummaryQuery(reservation.id, true);

  const { refetch: refetchFolio } = useFolioQuery(reservation.id);

  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [trueOutstandingBalance, setTrueOutstandingBalance] = useState(0);

  const summary = summaryResponse?.data;
  const isPending = finalizeCheckoutMutation.isPending || isSummaryLoading;

  const startDate = new Date(reservation.checkIn);
  const endDate = new Date(reservation.checkOut);
  const totalNights = Math.max(1, differenceInCalendarDays(endDate, startDate));

  const getOrdinalFloor = (floor: number | null | undefined): string => {
    if (floor === null || floor === undefined || (floor === '' as unknown)) return '';
    const num = Number(floor);
    if (isNaN(num)) return `${floor}`;
    const j = num % 10;
    const k = num % 100;
    if (j === 1 && k !== 11) return num + 'st';
    if (j === 2 && k !== 12) return num + 'nd';
    if (j === 3 && k !== 13) return num + 'rd';
    return num + 'th';
  };

  const formattedFloor = getOrdinalFloor(reservation.room.floor);
  const nightlyRate = Number(reservation.room.basePrice || reservation.room.baseRate || 0);

  // Dynamic real-time folio figures
  const totalCharges = summary ? Number(summary.totalCharges) : (Number(reservation.totalAmount) || 0);
  const totalPaid = summary ? Number(summary.totalPaid) : 0;
  const remainingBalance = summary ? Number(summary.remainingBalance) : 0;

  const formatPrice = (val: number | string) => formatCurrency(val, locale);

  const handlePreCheckout = async () => {
    try {
      // Live fresh API fetch to guarantee real-time balance
      const freshSummaryResp = await reservationsApi.getCheckoutSummary(reservation.id);
      const freshSummary = freshSummaryResp?.data || summary;

      const remaining = freshSummary ? Number(freshSummary.remainingBalance) : 0;
      setTrueOutstandingBalance(remaining);

      if (remaining <= 0) {
        // Zero balance -> settle immediately
        const result = await finalizeCheckoutMutation.mutateAsync({
          id: reservation.id,
          payload: {},
        });
        if (result.data.invoice?.id) {
          try {
            await invoicesApi.downloadInvoicePdf(result.data.invoice.id);
          } catch (err) {
            console.error('Failed to auto-download PDF', err);
          }
        }
        setIsSuccess(true);
        addToast(tCheckIn('checkOutSuccessTitle'), 'success');
      } else {
        // Outstanding balance -> open payment modal
        setIsPaymentOpen(true);
      }
    } catch (error) {
      const msg = (error as Error)?.message || 'Failed to prepare check-out';
      addToast(msg, 'error');
    }
  };

  const handleConfirmPayment = async ({
    method,
    amount,
    remark,
  }: {
    method: PaymentMethod;
    amount: number;
    remark: string;
  }) => {
    try {
      const result = await finalizeCheckoutMutation.mutateAsync({
        id: reservation.id,
        payload: {
          payment: {
            amount,
            method,
            reference: remark || undefined,
          },
        },
      });

      setIsPaymentOpen(false);

      if (result.data.settled) {
        let invoiceIdToDownload = result.data.invoice?.id;

        if (!invoiceIdToDownload) {
          try {
            const invList = await invoicesApi.getInvoices({ reservationId: reservation.id });
            if (invList.data && invList.data.length > 0) {
              invoiceIdToDownload = invList.data[0].id;
            }
          } catch (fetchErr) {
            console.error('Failed to fetch invoice for PDF fallback', fetchErr);
          }
        }

        if (invoiceIdToDownload) {
          try {
            await invoicesApi.downloadInvoicePdf(invoiceIdToDownload);
          } catch (err) {
            console.error('Failed to auto-download PDF', err);
          }
        }

        setIsSuccess(true);
        addToast(tCheckIn('checkOutSuccessTitle'), 'success');
      } else {
        addToast(
          `Recorded payment of ${formatCurrency(amount, locale)}. Remaining balance: ${formatCurrency(result.data.remainingBalance, locale)}. Full settlement is required for check-out.`,
          'info'
        );
        refetchSummary();
        refetchFolio();
      }
    } catch (error) {
      const msg = (error as Error)?.message || 'Failed during payment collection';
      addToast(msg, 'error');
    }
  };

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 relative overflow-y-auto overscroll-contain [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pb-8 font-poppins">
      {/* HEADER - OUTSIDE THE CARD */}
      <div className="flex items-center gap-2.5 mb-6 shrink-0 pl-1">
        <button
          onClick={onClose}
          className="cursor-pointer bg-secondary hover:bg-secondary-hover border border-border p-2 rounded-full transition-colors shrink-0 flex items-center justify-center shadow-none"
          title={tCheckIn('backToList')}
        >
          <ArrowLeft size={20} strokeWidth={1.5} className="text-foreground" />
        </button>
        <h2 className="text-large-text font-normal text-foreground font-poppins">
          {tCheckIn('checkOutDetailsTitle')}
        </h2>
      </div>

      {/* MAIN CARD */}
      <div className="bg-card rounded-[var(--radius-large)] shadow-card-shadow flex flex-1 flex-col overflow-hidden p-5 lg:p-8 relative">
        {/* Scrollable content */}
        <div className="flex-1 min-h-0 overflow-y-auto scrollbar-hide pr-2">
          <div className="flex flex-col gap-6 lg:gap-8">
            {/* PRIMARY GUEST */}
            <div className="flex items-center gap-4 lg:gap-6">
              {/* Avatar */}
              <div className="size-16 rounded-3xl bg-secondary dark:bg-[#354141] border border-border dark:border-[#485757] flex items-center justify-center shrink-0 shadow-2xs">
                <span className="text-base font-bold font-poppins text-foreground">
                  {reservation.guest.fullName
                    .trim()
                    .split(/\s+/)
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
              </div>
              {/* Info */}
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold font-poppins text-muted-foreground tracking-wider uppercase">
                  {tCheckIn('primaryGuest')}
                </span>
                <span className="text-lg font-semibold font-poppins text-foreground leading-6">
                  {reservation.guest.fullName}
                </span>
                <div className="flex items-center gap-2">
                  <Phone size={15} className="text-muted-foreground shrink-0" />
                  <span className="text-xs font-normal font-poppins text-muted-foreground">
                    {reservation.guest.phone}
                  </span>
                </div>
                {reservation.guest.email && (
                  <div className="flex items-center gap-2">
                    <Mail size={15} className="text-muted-foreground shrink-0" />
                    <span className="text-xs font-normal font-poppins text-muted-foreground">
                      {reservation.guest.email}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Divider */}
            <div className="h-px bg-muted-foreground/20 w-full" />

            {/* DURATION OF STAY + ROOM ALLOCATION */}
            <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-stretch">
              {/* Duration of Stay */}
              <div className="flex flex-col gap-4 flex-1">
                <span className="text-[10px] font-semibold font-poppins text-muted-foreground tracking-wider uppercase">
                  {tCheckIn('durationOfStay')}
                </span>
                {/* Duration Card */}
                <div className="flex items-center justify-between gap-4 bg-secondary/40 border border-border/50 rounded-3xl shadow-sm p-4 flex-1">
                  {/* Check-In */}
                  <div className="flex flex-col items-center gap-0 flex-1">
                    <span className="text-[10px] font-normal font-poppins text-muted-foreground">{tCheckIn('tableCheckIn').toUpperCase()}</span>
                    <span className="text-sm lg:text-base font-medium font-poppins text-foreground text-center">
                      {formatDate(startDate, locale)}
                    </span>
                  </div>
                  {/* Arrow */}
                  <div className="shrink-0 px-3">
                    <ArrowRight size={16} className="text-foreground" />
                  </div>
                  {/* Check-Out */}
                  <div className="flex flex-col items-center gap-0 flex-1">
                    <span className="text-[10px] font-normal font-poppins text-muted-foreground">{tCheckIn('tableCheckOut').toUpperCase()}</span>
                    <span className="text-sm lg:text-base font-medium font-poppins text-foreground text-center">
                      {formatDate(endDate, locale)}
                    </span>
                  </div>
                </div>
                {/* Total Duration */}
                <p className="text-xs font-medium font-poppins shrink-0">
                  <span className="text-foreground">{tCheckIn('totalDuration')}: </span>
                  <span className="text-muted-foreground">
                    {totalNights === 1 
                      ? tCheckIn('nightCount', { count: totalNights }) 
                      : tCheckIn('nightsCount', { count: totalNights })}
                  </span>
                </p>
              </div>

              {/* Room Allocation */}
              <div className="flex flex-col gap-4 flex-1">
                <span className="text-[10px] font-semibold font-poppins text-muted-foreground tracking-wider uppercase">
                  {tCheckIn('roomAllocation')}
                </span>
                {/* Room Card */}
                <div className="flex items-center gap-4 bg-secondary/40 border border-border/50 rounded-3xl shadow-sm p-4 flex-1">
                  {/* Room Number */}
                  <div className="size-12 rounded-xl flex items-center justify-center shrink-0 bg-secondary dark:bg-[#354141] border border-border dark:border-[#485757]">
                    <span className="text-base font-semibold font-poppins text-foreground">
                      {reservation.room.number}
                    </span>
                  </div>
                  {/* Room Info */}
                  <div className="flex-1 min-w-0 flex flex-col">
                    <span className="text-base font-medium font-poppins text-foreground capitalize">
                      {reservation.room.type.toLowerCase()}
                    </span>
                    {formattedFloor && (
                      <span className="text-xs font-normal font-poppins text-muted-foreground">
                        {formattedFloor} {tCheckIn('floor')}
                      </span>
                    )}
                  </div>
                  {/* Price */}
                  <div className="shrink-0 flex flex-col items-end">
                    <span className="text-base font-medium font-poppins text-foreground">
                      {formatPrice(nightlyRate)}
                    </span>
                    <span className="text-[10px] font-normal font-poppins text-muted-foreground">{tCheckIn('perNight')}</span>
                  </div>
                </div>
                {/* Nightly Rate */}
                <p className="text-xs font-normal font-poppins shrink-0">
                  <span className="text-foreground font-medium">{tCheckIn('nightlyRate')}: </span>
                  <span className="text-muted-foreground">{formatPrice(nightlyRate)} / {tCheckIn('perNight')}</span>
                </p>
              </div>
            </div>

            {/* FOLIOS & CHARGES */}
            <div className="flex flex-col gap-4">
              <span className="text-[10px] font-semibold font-poppins text-muted-foreground tracking-wider uppercase">
                {tCheckIn('foliosAndCharges')}
              </span>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-secondary/40 border border-border/50 rounded-3xl shadow-sm p-5 lg:p-6 w-full">
                <div className="grid grid-cols-3 gap-4 lg:gap-8 flex-1">
                  {/* Total Charges */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-normal font-poppins text-muted-foreground">
                      {tCheckIn('totalCharges')}
                    </span>
                    <span className="text-sm lg:text-base font-semibold font-poppins text-foreground">
                      {formatPrice(totalCharges)}
                    </span>
                  </div>

                  {/* Payments */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-normal font-poppins text-muted-foreground">
                      {tCheckIn('payments')}
                    </span>
                    <span className="text-sm lg:text-base font-semibold font-poppins text-foreground">
                      {formatPrice(totalPaid)}
                    </span>
                  </div>

                  {/* Balance Due */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-normal font-poppins text-muted-foreground">
                      {tCheckIn('balanceDue')}
                    </span>
                    <span
                      className={cn(
                        'text-sm lg:text-base font-semibold font-poppins',
                        remainingBalance > 0 ? 'text-[#EF4444]' : 'text-[#16A34A]'
                      )}
                    >
                      {formatPrice(remainingBalance)}
                    </span>
                  </div>
                </div>

                {/* View Folio Summary Button */}
                <button
                  type="button"
                  onClick={onViewFolioSummary}
                  className="h-10 px-5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold font-poppins flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-[0.97] cursor-pointer shrink-0 shadow-2xs self-start sm:self-center border border-transparent"
                >
                  <span>{tCheckIn('viewFolioSummary')}</span>
                  <ArrowUpRight size={15} strokeWidth={2.2} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Actions — single prominent Check-Out button pinned at bottom right */}
        {!isSuccess && (
          <div className="shrink-0 flex items-center justify-end pt-6 mt-auto">
            <Button
              onClick={handlePreCheckout}
              disabled={isPending}
              className="px-10 h-11 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm rounded-full transition-all duration-150 active:scale-[0.97] border border-transparent shadow-2xs flex items-center justify-center gap-2 cursor-pointer"
            >
              {isPending ? tCheckIn('processingCheckOut') : tCheckIn('completeCheckOut')}
              {!isPending && <ArrowUpRight size={16} strokeWidth={2} />}
            </Button>
          </div>
        )}
      </div>

      {/* Payment Modal */}
      <PaymentMethodModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        onConfirm={handleConfirmPayment}
        isPending={isPending}
        defaultAmount={trueOutstandingBalance}
      />

      {/* Success Modal Overlay */}
      {isSuccess && (
        <div className="fixed inset-0 z-[9999] bg-black/10 supports-backdrop-filter:backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <ActionSuccessCard
            title={tCheckIn('checkOutSuccessTitle')}
            description={
              <>
                {tCheckIn('checkOutSuccessDesc', { guest: reservation.guest.fullName })}
              </>
            }
            buttonText={tCheckIn('backToCheckInOut')}
            onButtonClick={onClose}
            imageSrc="/HD/image (3).png"
            className="w-full max-w-[500px]"
          />
        </div>
      )}
    </div>
  );
}

