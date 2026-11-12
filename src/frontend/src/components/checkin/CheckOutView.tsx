// frontend/src/components/checkin/CheckOutView.tsx
'use client';

import React, { useState } from 'react';
import { Reservation } from '@/types/reservations';
import { useFolioQuery, useCheckoutSummaryQuery } from '@/hooks/reservations/useReservations';
import { Button } from '@/components/ui/button';
import { ArrowLeft, MoreHorizontal, Plus } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { formatCurrency } from '@/lib/i18n/formatters';
import { AddFolioModal } from './AddFolioModal';

interface CheckOutViewProps {
  reservation: Reservation;
  onClose: () => void;
}

export function CheckOutView({ reservation, onClose }: CheckOutViewProps) {
  const locale = useLocale();
  const tCheckIn = useTranslations('CheckIn');
  const { data: folioResponse, isLoading: isFolioLoading } = useFolioQuery(reservation.id);
  const { data: summaryResponse } = useCheckoutSummaryQuery(reservation.id, true);

  const [isAddFolioOpen, setIsAddFolioOpen] = useState(false);

  const folio = folioResponse?.data;
  const summary = summaryResponse?.data;

  // Localized currency formatter with Birr (am) / ETB (en)
  const formatPrice = (val: number | string) => formatCurrency(val, locale);

  // Subtotal / Tax / Service Charge for display from server summary
  const subtotalDisplay = summary ? formatPrice(summary.subtotal) : (folio?.total ? formatPrice(folio.total) : formatPrice(0));
  const vatDisplay = summary ? formatPrice(summary.vat) : formatPrice(0);
  const serviceChargeDisplay = summary ? formatPrice(summary.serviceCharge) : formatPrice(0);
  const totalPaidNum = summary ? Number(summary.totalPaid) : 0;
  const totalPaidDisplay = formatPrice(totalPaidNum);
  const remainingBalanceDisplay = summary ? formatPrice(summary.remainingBalance) : formatPrice(0);

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 relative overflow-y-auto overscroll-contain [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pb-8 font-poppins">
      {/* HEADER - OUTSIDE THE CARD */}
      <div className="flex items-center gap-2.5 mb-6 shrink-0 pl-1">
        <button
          onClick={onClose}
          className="cursor-pointer bg-secondary hover:bg-secondary-hover border border-border p-2 rounded-full transition-all duration-150 active:scale-[0.97] shrink-0 flex items-center justify-center shadow-2xs"
          title={tCheckIn('backToDetails')}
        >
          <ArrowLeft size={20} strokeWidth={1.5} className="text-foreground" />
        </button>
        <h2 className="text-large-text font-normal text-foreground font-poppins">
          {tCheckIn('folioSummaryTitle')}
        </h2>
      </div>

      {/* MAIN CARD */}
      <div className="shrink-0 flex flex-col p-6 md:p-8 bg-card rounded-xl shadow-md border border-border/60">
        {/* ADD FOLIO BUTTON - TOP RIGHT INSIDE CARD */}
        <div className="flex justify-end mb-4 shrink-0">
          <Button
            onClick={() => setIsAddFolioOpen(true)}
            className="rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold px-7 py-2.5 h-10 shadow-2xs flex items-center gap-2 border border-transparent transition-all duration-150 active:scale-[0.97] cursor-pointer text-xs sm:text-sm font-poppins"
          >
            <Plus size={18} strokeWidth={2.5} />
            {tCheckIn('addFolioButton')}
          </Button>
        </div>

        {/* FLUID RESPONSIVE FOLIO ITEMS TABLE & SUMMARY */}
        <div className="w-full overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <table className="w-full text-left border-collapse min-w-[600px] md:min-w-0 table-fixed">
            <thead>
              <tr className="border-b border-border">
                <th className="py-4 pl-6 pr-4 w-[34%] font-medium text-sm text-muted-foreground text-left">{tCheckIn('tableDescription')}</th>
                <th className="py-4 px-4 w-[14%] font-medium text-sm text-muted-foreground text-left">{tCheckIn('tableQuantity')}</th>
                <th className="py-4 px-4 w-[22%] min-w-[120px] font-medium text-sm text-muted-foreground text-left">{tCheckIn('tableUnitPrice')}</th>
                <th className="py-4 px-4 w-[22%] min-w-[120px] font-medium text-sm text-muted-foreground text-left">{tCheckIn('tableTotal')}</th>
                <th className="py-4 pl-2 pr-6 w-[8%] min-w-[70px] font-medium text-sm text-muted-foreground text-center">{tCheckIn('tableActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 border-b border-border text-sm font-normal text-foreground">
              {isFolioLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-sm font-normal text-muted-foreground">
                    {tCheckIn('loadingFolio')}
                  </td>
                </tr>
              ) : folio?.items?.length ? (
                folio.items.map((item) => {
                  let qty = 1;
                  let unitPrice = Number(item.amount);

                  if (item.category === 'ROOM' && reservation.nights > 0) {
                    qty = reservation.nights;
                    unitPrice = Number(item.amount) / qty;
                  }

                  return (
                    <tr key={item.id} className="text-sm font-normal text-foreground hover:bg-accent/20 transition-colors">
                      <td className="py-4 pl-6 pr-4 text-sm font-normal text-foreground truncate">
                        {item.description || (item.category === 'ROOM' ? tCheckIn('roomCharge') : item.category)}
                      </td>
                      <td className="py-4 px-4 font-normal text-foreground">
                        {qty}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap tabular-nums font-normal text-foreground">
                        {formatPrice(unitPrice)}
                      </td>
                      <td className="py-4 px-4 font-normal whitespace-nowrap tabular-nums text-foreground">
                        {formatPrice(item.amount)}
                      </td>
                      <td className="py-4 pl-2 pr-6 text-center">
                        <button className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors text-muted-foreground inline-flex">
                          <MoreHorizontal size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-sm font-normal text-muted-foreground">
                    {tCheckIn('noFolioItems')}
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="bg-secondary">
              {/* Subtotal */}
              <tr>
                <td colSpan={2} className="pt-5 pb-2 pl-6 border-none"></td>
                <td className="pt-5 pb-2 px-4 text-sm font-semibold text-foreground border-none whitespace-nowrap">
                  {tCheckIn('subtotal')}
                </td>
                <td className="pt-5 pb-2 px-4 text-sm font-semibold text-foreground border-none whitespace-nowrap tabular-nums">
                  {subtotalDisplay}
                </td>
                <td className="pt-5 pb-2 pr-6 border-none"></td>
              </tr>

              {/* VAT (15%) */}
              <tr>
                <td colSpan={2} className="py-2 pl-6 border-none"></td>
                <td className="py-2 px-4 text-sm font-semibold text-foreground border-none whitespace-nowrap">
                  {tCheckIn('vat')}
                </td>
                <td className="py-2 px-4 text-sm font-semibold text-foreground border-none whitespace-nowrap tabular-nums">
                  {vatDisplay}
                </td>
                <td className="py-2 pr-6 border-none"></td>
              </tr>

              {/* Service Charge (10%) */}
              <tr>
                <td colSpan={2} className="py-2 pl-6 border-none"></td>
                <td className="py-2 px-4 text-sm font-semibold text-foreground border-none whitespace-nowrap">
                  {tCheckIn('serviceCharge')}
                </td>
                <td className="py-2 px-4 text-sm font-semibold text-foreground border-none whitespace-nowrap tabular-nums">
                  {serviceChargeDisplay}
                </td>
                <td className="py-2 pr-6 border-none"></td>
              </tr>

              {/* Less: Payments Received */}
              {totalPaidNum > 0 && (
                <tr>
                  <td colSpan={2} className="py-2 pl-6 border-none"></td>
                  <td className="py-2 px-4 text-sm font-semibold text-foreground border-none whitespace-nowrap">
                    {tCheckIn('lessPaymentsReceived')}
                  </td>
                  <td className="py-2 px-4 text-sm font-semibold text-foreground border-none whitespace-nowrap tabular-nums">
                    -{totalPaidDisplay}
                  </td>
                  <td className="py-2 pr-6 border-none"></td>
                </tr>
              )}

              {/* Grand Total Highlight Bar */}
              <tr>
                <td colSpan={2} className="pt-2 pb-5 pl-6 border-none"></td>
                <td className="pt-2 pb-5 p-0 border-none">
                  <div className="bg-primary text-primary-foreground py-2.5 pl-4 pr-2 font-semibold text-sm whitespace-nowrap flex items-center">
                    {tCheckIn('grandTotal')}
                  </div>
                </td>
                <td className="pt-2 pb-5 p-0 border-none">
                  <div className="w-fit bg-primary text-primary-foreground py-2.5 pl-4 pr-5 font-semibold text-sm whitespace-nowrap tabular-nums flex items-center">
                    {remainingBalanceDisplay}
                  </div>
                </td>
                <td className="pt-2 pb-5 pr-6 border-none"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <AddFolioModal
        isOpen={isAddFolioOpen}
        onClose={() => setIsAddFolioOpen(false)}
        reservationId={reservation.id}
      />
    </div>
  );
}

