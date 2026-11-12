import React, { useState } from 'react';
import { 
  useReservationDetailQuery, 
  useChangeReservationStatusMutation, 
  useReinstateReservationMutation,
} from '@/hooks/reservations/useReservations';
import { useToastStore } from '@/store/toast.store';
import { 
  ArrowLeft, User, Globe, PhoneCall, BedDouble, AlertCircle, 
  CalendarDays, CircleDollarSign, Footprints, ArrowUpRight, 
  Pencil, CalendarPlus, CreditCard, RotateCcw 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslations, useLocale } from 'next-intl';

import { EditReservationModal } from './EditReservationModal';
import { PrepaymentModal } from './PrepaymentModal';
import { ReservationHistorySection } from './ReservationHistorySection';
import { useAuthStore } from '@/store/auth.store';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  formatReservationStatus,
  formatRoomType,
  formatRoomStatus,
  formatCurrency,
  formatDate as formatI18nDate,
} from '@/lib/i18n/formatters';

interface ReservationDetailsViewProps {
  reservationId: number;
  onClose: () => void;
  onOpenGuestProfile?: (guestId: number) => void;
}

const STATUS_BADGES: Record<string, string> = {
  CONFIRMED: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
  PENDING: 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800',
  CHECKED_IN: 'bg-purple-100 dark:bg-purple-950/70 text-purple-800 dark:text-purple-300 border-purple-300 dark:border-purple-800',
  CHECKED_OUT: 'bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-800',
  CANCELLED: 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800',
  NO_SHOW: 'bg-secondary dark:bg-[#354141] text-muted-foreground dark:text-neutral-300 border-border dark:border-[#485757]',
};

function formatDate(dateStr?: string | Date, locale: string = 'en') {
  if (!dateStr) return '—';
  return formatI18nDate(dateStr, locale);
}

export function ReservationDetailsView({ reservationId, onClose, onOpenGuestProfile }: ReservationDetailsViewProps) {
  const locale = useLocale();
  const tReservations = useTranslations('Reservations');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');

  const addToast = useToastStore((state) => state.addToast);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPrepaymentModalOpen, setIsPrepaymentModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'CONFIRMED' | 'CANCELLED' | 'NO_SHOW' | 'REINSTATE' | null>(null);

  const { data: reservationData, isLoading } = useReservationDetailQuery(reservationId);
  const statusMutation = useChangeReservationStatusMutation();
  const reinstateMutation = useReinstateReservationMutation();
  const user = useAuthStore((state) => state.user);
  const canViewHistory = user?.role === 'ADMIN' || user?.role === 'OWNER' || user?.role === 'MANAGER';

  const reservation = reservationData?.data;

  const confirmMessage = confirmAction === 'CANCELLED'
    ? tReservations('confirmCancelDesc')
    : confirmAction === 'REINSTATE'
    ? tReservations('confirmReinstateDesc')
    : tReservations('confirmApproveDesc');

  const handleStatusChange = (newStatus: 'CONFIRMED' | 'CANCELLED' | 'NO_SHOW' | 'REINSTATE') => {
    if (!reservation) return;
    setConfirmAction(newStatus);
  };

  const handleConfirmAction = async () => {
    if (!reservation || !confirmAction) return;
    try {
      if (confirmAction === 'REINSTATE') {
        await reinstateMutation.mutateAsync(reservation.id);
        addToast(tReservations('reinstatedSuccess'), 'success');
      } else {
        await statusMutation.mutateAsync({ id: reservation.id, payload: { status: confirmAction } });
        addToast(tReservations('statusChangedSuccess'), 'success');
      }
      setConfirmAction(null);
    } catch {
      setConfirmAction(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-20 text-muted-foreground font-semibold">
        <span className="animate-pulse">{tReservations('loadingReservations')}</span>
      </div>
    );
  }

  if (!reservation) {
    return (
      <div className="flex flex-col gap-4 p-6 items-center justify-center">
        <p className="text-muted-foreground font-semibold">{tReservations('noReservationsFound')}</p>
        <Button onClick={onClose} className="bg-primary px-6 py-2 rounded-full text-primary-foreground font-semibold cursor-pointer shadow-2xs">
          {tReservations('goBack')}
        </Button>
      </div>
    );
  }

  const SourceIcon = reservation.source === 'PHONE' ? PhoneCall : reservation.source === 'ONLINE' ? Globe : Footprints;
  const nights = reservation.nights || 1;
  const totalAmount = Number(reservation.totalAmount) || 0;
  
  // Calculate subTotal and 10% tax so Sub Total + Tax ALWAYS equals totalAmount
  const subTotal = totalAmount / 1.10;
  const tax = totalAmount - subTotal;
  const roomPrice = reservation.room.basePrice || reservation.room.baseRate || '0';
  const ratePerNight = nights > 0 ? subTotal / nights : parseFloat(roomPrice);

  return (
    <div className="flex flex-col h-full animate-in fade-in zoom-in-95 duration-200">
      
      {/* Header Area */}
      <div className="flex items-center justify-between gap-4 mb-6 shrink-0">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onClose} aria-label={tReservations('goBack')} className="size-10 rounded-full bg-secondary hover:bg-secondary-hover border border-border p-2 cursor-pointer shadow-2xs transition-all active:scale-[0.97]">
            <ArrowLeft className="w-4 h-4 text-foreground" />
          </Button>
          <h2 className="text-h3 font-bold text-foreground tracking-tight">{tReservations('reservationDetails')}</h2>
        </div>
        
        {/* Contextual Action Button at Top */}
        {reservation.status === 'CHECKED_IN' && (
          <Button 
            onClick={() => setIsEditModalOpen(true)}
            className="h-10 px-5 bg-primary hover:bg-primary-hover text-primary-foreground shadow-2xs font-semibold font-poppins text-xs rounded-full transition-all duration-150 active:scale-[0.97] border border-transparent cursor-pointer flex items-center gap-2"
          >
            <CalendarPlus className="w-4 h-4" />
            {tReservations('extendStay')}
          </Button>
        )}

        {(reservation.status === 'PENDING' || reservation.status === 'CONFIRMED') && (
          <Button 
            onClick={() => setIsEditModalOpen(true)}
            className="h-10 px-5 bg-secondary hover:bg-secondary-hover border border-border text-foreground shadow-2xs font-medium font-poppins text-xs rounded-full transition-all duration-150 active:scale-[0.97] cursor-pointer flex items-center gap-2"
          >
            <Pencil className="w-4 h-4" />
            {tReservations('editReservation')}
          </Button>
        )}

        {reservation.status === 'NO_SHOW' && (
          <Button 
            onClick={() => setConfirmAction('REINSTATE')}
            className="h-10 px-5 bg-primary hover:bg-primary-hover text-primary-foreground shadow-2xs font-semibold font-poppins text-xs rounded-full transition-all duration-150 active:scale-[0.97] border border-transparent cursor-pointer flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            {tReservations('reinstateReservation')}
          </Button>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pb-10 pr-3 sm:pr-4">
        
        {/* Top Header Card */}
        <div className="bg-card rounded-3xl border border-border/60 shadow-sm p-5 flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium font-poppins text-foreground">
              {tReservations('bookingId')} #BI-00{reservation.id}
            </span>
            <SourceIcon className="w-4 h-4 text-foreground" />
          </div>
          <span className={`px-4 py-1.5 text-xs font-normal font-poppins rounded-full border tracking-wide capitalize ${STATUS_BADGES[reservation.status] || 'bg-muted text-muted-foreground border-border'}`}>
            {formatReservationStatus(reservation.status, tEnums)}
          </span>
        </div>

        {/* 2-Column Side-by-Side Layout via 12-Col Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
          
          {/* Column 1: Left (Guest & Booking) - 7 of 12 columns */}
          <div className="xl:col-span-7 flex flex-col justify-between gap-6 bg-card rounded-3xl border border-border/60 shadow-sm p-6 h-full">
            
            {/* Guest & Booking side-by-side on lg screens */}
            <div className="flex flex-col lg:flex-row gap-8">
              
              {/* Guest Information */}
              <div className="flex-1 flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <User className="w-5 h-5 text-foreground" />
                  <h4 className="text-sm font-medium font-poppins text-foreground">{tReservations('guestDetails')}</h4>
                </div>
                <div className="flex flex-col gap-5 mt-2">
                  <div className="flex flex-col sm:flex-row justify-between gap-4">
                    <div className="flex flex-col gap-3 text-xs font-poppins">
                      <span className="text-foreground">{tReservations('guestFullName')}</span>
                      <span className="text-foreground">{tReservations('phone')}</span>
                      <span className="text-foreground">{tReservations('email')}</span>
                    </div>
                    <div className="flex flex-col gap-3 text-xs font-poppins text-muted-foreground sm:text-right">
                      <span>{reservation.guest.fullName}</span>
                      <span>{reservation.guest.phone}</span>
                      <span className="truncate max-w-[150px]" title={reservation.guest.email || ''}>{reservation.guest.email || '—'}</span>
                    </div>
                  </div>
                  
                  <Button onClick={() => onOpenGuestProfile?.(reservation.guestId)} className="w-fit bg-primary hover:bg-primary-hover text-primary-foreground font-semibold font-poppins text-xs rounded-full px-5 h-10 mt-2 cursor-pointer transition-all duration-150 active:scale-[0.97] border border-transparent shadow-2xs flex items-center">
                    {tReservations('viewGuestProfile')}
                    <ArrowUpRight className="w-3.5 h-3.5 ml-2" />
                  </Button>
                </div>
              </div>

              {/* Divider on LG */}
              <div className="hidden lg:block w-px bg-border self-stretch mx-2" />

              {/* Booking Information */}
              <div className="flex-1 min-w-0 flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <CalendarDays className="w-5 h-5 text-foreground" />
                  <h4 className="text-sm font-medium font-poppins text-foreground">{tReservations('bookingDetails')}</h4>
                </div>
                <div className="flex flex-col gap-3 text-xs font-poppins mt-2">
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">{tReservations('checkIn')}</span>
                    <span className="text-muted-foreground">{formatDate(reservation.checkIn, locale)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">{tReservations('checkOut')}</span>
                    <span className="text-muted-foreground">{formatDate(reservation.checkOut, locale)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">{tReservations('nights')}</span>
                    <span className="text-muted-foreground">{tReservations('nightsCount', { count: nights })}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">{tReservations('adults')}</span>
                    <span className="text-muted-foreground">{tReservations('adultsCount', { count: reservation.adults })}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">{tReservations('children')}</span>
                    <span className="text-muted-foreground">{tReservations('childrenCount', { count: reservation.children })}</span>
                  </div>
                </div>

                {/* Notes single-row item with background container */}
                <div className="bg-secondary dark:bg-[#232a2e] rounded-2xl border border-border px-3.5 py-2.5 mt-2 flex items-center justify-between gap-2 min-w-0">
                  <span className="text-xs font-medium font-poppins text-foreground shrink-0">{tReservations('specialNotes')}</span>
                  {reservation.notes ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="text-xs font-poppins text-muted-foreground truncate max-w-[160px] sm:max-w-[200px] text-right cursor-help">
                          {reservation.notes}
                        </span>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs break-words bg-popover text-popover-foreground border border-border rounded-xl text-xs p-3">
                        <p className="font-poppins">{reservation.notes}</p>
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <span className="text-xs font-poppins text-muted-foreground/60 italic">{tReservations('noNotes')}</span>
                  )}
                </div>
              </div>
              
            </div>

            {/* Alert / Status Bar at bottom of Left Column */}
            <div className={`mt-4 flex items-center gap-3 p-4 rounded-2xl shadow-2xs border ${
              reservation.status === 'CANCELLED' 
                ? 'bg-[#FEF2F2] dark:bg-rose-950/40 border-[#FECACA] dark:border-rose-800/60 text-[#991B1B] dark:text-rose-300' 
                : reservation.status === 'PENDING'
                ? 'bg-[#FFFBEB] dark:bg-amber-950/40 border-[#FDE68A] dark:border-amber-800/60 text-[#92400E] dark:text-amber-300'
                : 'bg-[#F7FEE7] dark:bg-primary/15 border-[#D9F99D] dark:border-primary/30 text-foreground'
            }`}>
              <AlertCircle strokeWidth={1.5} className={`w-5 h-5 shrink-0 ${
                reservation.status === 'CANCELLED' ? 'text-[#991B1B] dark:text-rose-400' :
                reservation.status === 'PENDING' ? 'text-[#92400E] dark:text-amber-400' :
                'text-foreground dark:text-primary'
              }`} />
              <p className="text-sm font-poppins font-normal leading-snug">
                {reservation.status === 'CANCELLED' ? tReservations('confirmCancelDesc') :
                 reservation.status === 'CONFIRMED' ? tReservations('statusChangedSuccess') : 
                 reservation.status === 'PENDING' ? tReservations('subtitle') :
                 `${tReservations('status')}: ${formatReservationStatus(reservation.status, tEnums)}.`}
              </p>
            </div>

          </div>

          {/* Column 2: Right (Room & Payment) - 5 of 12 columns */}
          <div className="xl:col-span-5 flex flex-col justify-between gap-6 bg-card rounded-3xl border border-border/60 shadow-sm p-6 h-full">
            
            {/* Room Information */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <BedDouble className="w-5 h-5 text-foreground" />
                <h4 className="text-sm font-medium font-poppins text-foreground">{tReservations('roomDetails')}</h4>
              </div>
              <div className="flex flex-col gap-3 text-xs font-poppins mt-2">
                <div className="flex justify-between items-center">
                  <span className="text-foreground">{tReservations('room')}</span>
                  <span className="text-muted-foreground">{tReservations('roomNumber', { number: reservation.room.number })}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-foreground">{tCommon('type')}</span>
                  <span className="text-muted-foreground capitalize">{formatRoomType(reservation.room.type, tEnums)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-foreground">{tReservations('ratePerNight')}</span>
                  <span className="text-muted-foreground">{formatCurrency(roomPrice, locale)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-foreground">{tReservations('status')}</span>
                  <span className="text-muted-foreground capitalize">{formatRoomStatus(reservation.room.status, tEnums)}</span>
                </div>
              </div>
            </div>

            <div className="w-full h-px bg-border my-2" />

            {/* Payment Information */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <CircleDollarSign className="w-5 h-5 text-foreground" />
                <h4 className="text-sm font-medium font-poppins text-foreground">{tReservations('paymentSummary')}</h4>
              </div>
              <div className="flex flex-col gap-3 text-xs font-poppins mt-2">
                <div className="flex justify-between items-center">
                  <span className="text-foreground">{tReservations('ratePerNight')}</span>
                  <span className="text-muted-foreground">{formatCurrency(ratePerNight, locale)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-foreground">{tReservations('nights')}</span>
                  <span className="text-muted-foreground">{nights}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-foreground">{tReservations('subtotal')}</span>
                  <span className="text-muted-foreground">{formatCurrency(subTotal, locale)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-foreground">{tReservations('tax')}</span>
                  <span className="text-muted-foreground">{formatCurrency(tax, locale)}</span>
                </div>
                <div className="flex justify-between items-center pt-3 border-t border-border border-dashed mt-1">
                  <span className="text-foreground font-semibold text-sm">{tReservations('total')}</span>
                  <span className="text-foreground font-bold text-sm">{formatCurrency(reservation.totalAmount, locale)}</span>
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* Action Buttons (Cancel / Prepayment / Extend / Reinstate) */}
        <div className="mt-8 flex flex-wrap justify-end items-center gap-3">
          {(reservation.status === 'PENDING' || reservation.status === 'CONFIRMED') && (
            <Button 
              onClick={() => handleStatusChange('CANCELLED')}
              disabled={statusMutation.isPending}
              className="w-full sm:w-auto h-10 px-6 bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold font-poppins text-xs rounded-full shadow-2xs transition-all duration-150 active:scale-[0.97] cursor-pointer border border-transparent"
            >
              {statusMutation.isPending ? tCommon('loading') : tReservations('cancelReservation')}
            </Button>
          )}

          {reservation.status === 'PENDING' && (
            <Button 
              onClick={() => setIsPrepaymentModalOpen(true)}
              className="w-full sm:w-auto h-10 px-7 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold font-poppins text-xs rounded-full shadow-2xs transition-all duration-150 active:scale-[0.97] cursor-pointer border border-transparent flex items-center gap-2"
            >
              <CreditCard className="w-3.5 h-3.5" />
              {tReservations('recordPrepayment')}
            </Button>
          )}

          {reservation.status === 'NO_SHOW' && (
            <Button 
              onClick={() => setConfirmAction('REINSTATE')}
              disabled={reinstateMutation.isPending}
              className="w-full sm:w-auto h-10 px-7 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold font-poppins text-xs rounded-full shadow-2xs transition-all duration-150 active:scale-[0.97] cursor-pointer border border-transparent flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              {reinstateMutation.isPending ? tReservations('updating') : tReservations('reinstateReservation')}
            </Button>
          )}
        </div>

        {/* Reservation History for authorized users */}
        {canViewHistory && (
          <ReservationHistorySection reservationId={reservationId} />
        )}

      </div>

      {/* Edit / Extend Modal */}
      {isEditModalOpen && (
        <EditReservationModal 
          isOpen={isEditModalOpen} 
          onClose={() => setIsEditModalOpen(false)} 
          reservation={reservation} 
        />
      )}

      {/* Prepayment Modal */}
      {isPrepaymentModalOpen && (
        <PrepaymentModal
          isOpen={isPrepaymentModalOpen}
          onClose={() => setIsPrepaymentModalOpen(false)}
          reservationId={reservation.id}
          totalAmount={Number(reservation.totalAmount)}
          guestName={reservation.guest.fullName}
          roomNumber={reservation.room.number}
          isPhoneBooking={reservation.source === 'PHONE'}
        />
      )}

      {/* Confirmation Dialog */}
      <AlertDialog open={confirmAction !== null} onOpenChange={(open) => !open && setConfirmAction(null)}>
        <AlertDialogContent className="rounded-[var(--radius-large)] font-poppins">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-poppins">
              {tReservations('confirmActionTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription className="font-poppins text-xs leading-relaxed">
              {confirmMessage}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2.5">
            <AlertDialogCancel className="font-poppins h-10 rounded-full text-xs cursor-pointer">{tCommon('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant={confirmAction === 'CANCELLED' ? 'destructive' : 'default'}
              onClick={handleConfirmAction}
              disabled={statusMutation.isPending || reinstateMutation.isPending}
              className="font-poppins h-10 rounded-full text-xs cursor-pointer bg-primary hover:bg-primary-hover text-primary-foreground"
            >
              {statusMutation.isPending || reinstateMutation.isPending
                ? tCommon('loading')
                : tCommon('confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}