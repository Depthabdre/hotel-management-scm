'use client';

import React, { useState } from 'react';
import { Reservation } from '@/types/reservations';
import { Button } from '@/components/ui/button';
import { useCheckInMutation } from '@/hooks/reservations/useReservations';
import { differenceInCalendarDays } from 'date-fns';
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
import { ActionSuccessCard } from '@/components/ui/ActionSuccessCard';
import { Calendar as CalendarIcon, Phone, Mail, ArrowRight, BedDouble, User } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { formatCurrency, formatDate } from '@/lib/i18n/formatters';

interface CompleteCheckInStepProps {
  reservation: Reservation;
  onComplete: () => void;
  onBack: () => void;
}

export function CompleteCheckInStep({ reservation, onComplete, onBack }: CompleteCheckInStepProps) {
  const locale = useLocale();
  const tCheckIn = useTranslations('CheckIn');
  const tCommon = useTranslations('Common');
  const tReservations = useTranslations('Reservations');

  const checkInMutation = useCheckInMutation();
  const addToast = useToastStore((state) => state.addToast);
  const [isSuccess, setIsSuccess] = useState(false);

  const startDate = new Date(reservation.checkIn);
  const endDate = new Date(reservation.checkOut);
  const totalNights = Math.max(1, differenceInCalendarDays(endDate, startDate));
  
  const getOrdinalFloor = (floor: number | null | undefined): string => {
    if (floor === null || floor === undefined || floor === '' as unknown) return '';
    const num = Number(floor);
    if (isNaN(num)) return `${floor}`;
    const j = num % 10;
    const k = num % 100;
    if (j === 1 && k !== 11) return num + "st";
    if (j === 2 && k !== 12) return num + "nd";
    if (j === 3 && k !== 13) return num + "rd";
    return num + "th";
  };
  
  const formattedFloor = getOrdinalFloor(reservation.room.floor);
  const nightlyRate = Number(reservation.room.basePrice || reservation.room.baseRate || 0);

  const handleComplete = async () => {
    try {
      await checkInMutation.mutateAsync(reservation.id);
      setIsSuccess(true);
      addToast(tCheckIn('checkInSuccessTitle'), 'success');
    } catch (err) {
      const msg = (err as Error)?.message || 'Failed to complete check-in';
      addToast(msg, 'error');
    }
  };

  return (
    <div className="bg-card rounded-[var(--radius-large)] shadow-card-shadow flex flex-1 flex-col max-h-[calc(100vh-14rem)] overflow-hidden p-5 lg:p-8 animate-in fade-in slide-in-from-top-2 duration-200 relative font-poppins">
      
      {/* Scrollable content */}
      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-hide pr-2">
        <div className="flex flex-col gap-6 lg:gap-8">

          {/* PRIMARY GUEST */}
          <div className="flex items-center gap-4 lg:gap-6">
            {/* Avatar */}
            <div className="size-16 rounded-3xl bg-secondary dark:bg-[#354141] border border-border dark:border-[#485757] flex items-center justify-center shrink-0 shadow-2xs">
              <span className="text-base font-bold font-poppins text-foreground">
                {reservation.guest.fullName.trim().split(/\s+/).map(n => n[0]).join('').slice(0, 2).toUpperCase()}
              </span>
            </div>
            {/* Info */}
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-semibold font-poppins text-muted-foreground tracking-wider uppercase">{tCheckIn('primaryGuest')}</span>
              <span className="text-lg font-semibold font-poppins text-foreground leading-6">{reservation.guest.fullName}</span>
              <div className="flex items-center gap-2">
                <Phone size={15} className="text-muted-foreground shrink-0" />
                <span className="text-xs font-normal font-poppins text-muted-foreground">{reservation.guest.phone}</span>
              </div>
              {reservation.guest.email && (
                <div className="flex items-center gap-2">
                  <Mail size={15} className="text-muted-foreground shrink-0" />
                  <span className="text-xs font-normal font-poppins text-muted-foreground">{reservation.guest.email}</span>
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
              <span className="text-[10px] font-semibold font-poppins text-muted-foreground tracking-wider uppercase">{tCheckIn('durationOfStay')}</span>
              {/* Duration Card */}
              <div className="flex items-center justify-between gap-4 bg-secondary/40 border border-border/50 rounded-3xl shadow-sm p-4 flex-1">
                {/* Check-In */}
                <div className="flex flex-col items-center gap-0 flex-1">
                  <span className="text-[10px] font-normal font-poppins text-muted-foreground">{tCheckIn('tableCheckIn').toUpperCase()}</span>
                  <span className="text-sm lg:text-base font-medium font-poppins text-foreground text-center">{formatDate(startDate, locale)}</span>
                </div>
                {/* Arrow */}
                <div className="shrink-0 px-3">
                  <ArrowRight size={16} className="text-foreground" />
                </div>
                {/* Check-Out */}
                <div className="flex flex-col items-center gap-0 flex-1">
                  <span className="text-[10px] font-normal font-poppins text-muted-foreground">{tCheckIn('tableCheckOut').toUpperCase()}</span>
                  <span className="text-sm lg:text-base font-medium font-poppins text-foreground text-center">{formatDate(endDate, locale)}</span>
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
              <span className="text-[10px] font-semibold font-poppins text-muted-foreground tracking-wider uppercase">{tCheckIn('roomAllocation')}</span>
              {/* Room Card */}
              <div className="flex items-center gap-4 bg-secondary/40 border border-border/50 rounded-3xl shadow-sm p-4 flex-1">
                {/* Room Number */}
                <div className="size-12 rounded-xl flex items-center justify-center shrink-0 bg-secondary dark:bg-[#354141] border border-border dark:border-[#485757]">
                  <span className="text-base font-semibold font-poppins text-foreground">{reservation.room.number}</span>
                </div>
                {/* Room Info */}
                <div className="flex-1 min-w-0 flex flex-col">
                  <span className="text-base font-medium font-poppins text-foreground capitalize">{reservation.room.type.toLowerCase()}</span>
                  {formattedFloor && (
                    <span className="text-xs font-normal font-poppins text-muted-foreground">{formattedFloor} {tCheckIn('floor')}</span>
                  )}
                </div>
                {/* Price */}
                <div className="shrink-0 flex flex-col items-end">
                  <span className="text-base font-medium font-poppins text-foreground">{formatCurrency(nightlyRate, locale)}</span>
                  <span className="text-[10px] font-normal font-poppins text-muted-foreground">{tCheckIn('perNight')}</span>
                </div>
              </div>
              {/* Nightly Rate */}
              <p className="text-xs font-normal font-poppins shrink-0">
                <span className="text-foreground font-medium">{tCheckIn('nightlyRate')}: </span>
                <span className="text-muted-foreground">{formatCurrency(nightlyRate, locale)} / {tCheckIn('perNight')}</span>
              </p>
            </div>
          </div>

        </div>
      </div>

      {/* Actions — pinned at bottom */}
      {!isSuccess && (
        <div className="shrink-0 flex items-center justify-end pt-4 mt-auto">
          <div className="grid grid-cols-2 gap-3 w-full lg:w-[40%]">
            <Button
              onClick={onBack}
              className="w-full h-10 rounded-full bg-secondary hover:bg-secondary-hover border border-border text-foreground text-sm font-medium font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] shadow-2xs"
            >
              {tCommon('previous')}
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  disabled={checkInMutation.isPending}
                  className="w-full h-10 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] border border-transparent shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap px-4"
                >
                  {checkInMutation.isPending ? tCheckIn('completingCheckIn') : tCheckIn('completeTitle')}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="data-[size=default]:max-w-none data-[size=default]:sm:max-w-none w-auto max-w-[90vw] shrink-0 rounded-2xl bg-popover border border-border text-popover-foreground p-6 sm:p-8 font-poppins">
                <AlertDialogHeader className="flex flex-col gap-2 text-center sm:text-center space-y-0 items-center">
                  <div className="w-full flex justify-center mb-2">
                    <div className="size-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground">
                      <CalendarIcon size={24} />
                    </div>
                  </div>
                  <AlertDialogTitle className="font-poppins text-h4 sm:text-h3 font-semibold text-foreground text-center w-full">
                    {tCheckIn('confirmCheckInModalTitle')}
                  </AlertDialogTitle>
                  <AlertDialogDescription className="font-poppins text-xs sm:text-sm text-muted-foreground text-center w-full leading-snug tracking-tight">
                    {tCheckIn('confirmCheckInModalDesc', { guest: reservation.guest.fullName, room: reservation.room.number })}
                  </AlertDialogDescription>
                </AlertDialogHeader>

                <div className="flex flex-col gap-4 py-4 pt-4 mt-2 border-t border-border w-full">
                  {/* Row 1: Guest */}
                  <div className="flex items-start gap-3">
                    <User size={18} className="text-foreground shrink-0 mt-0.5" />
                    <div className="flex flex-col">
                      <span className="text-[12px] font-poppins text-muted-foreground leading-tight mb-1">{tCheckIn('primaryGuest')}</span>
                      <span className="text-[14px] font-poppins font-medium text-foreground leading-tight">{reservation.guest.fullName}</span>
                    </div>
                  </div>

                  {/* Row 2: Stay Date */}
                  <div className="flex items-start gap-3">
                    <CalendarIcon size={18} className="text-foreground shrink-0 mt-0.5" />
                    <div className="flex flex-col">
                      <span className="text-[12px] font-poppins text-muted-foreground leading-tight mb-1">{tCheckIn('durationOfStay')}</span>
                      <span className="text-[14px] font-poppins font-medium text-foreground leading-tight mb-1">
                        {formatDate(startDate, locale)} - {formatDate(endDate, locale)}
                      </span>
                      <span className="text-[12px] font-poppins text-muted-foreground leading-tight">
                        {totalNights === 1 
                          ? tCheckIn('nightCount', { count: totalNights }) 
                          : tCheckIn('nightsCount', { count: totalNights })}
                      </span>
                    </div>
                  </div>

                  {/* Row 3: Room */}
                  <div className="flex items-start gap-3">
                    <BedDouble size={18} className="text-foreground shrink-0 mt-0.5" />
                    <div className="flex flex-col">
                      <span className="text-[12px] font-poppins text-muted-foreground leading-tight mb-1">{tReservations('room')}</span>
                      <span className="text-[14px] font-poppins font-medium text-foreground leading-tight">{reservation.room.number}</span>
                    </div>
                  </div>
                </div>

                <AlertDialogFooter className="m-0 p-0 border-none bg-transparent flex flex-col items-center justify-center gap-3 sm:flex-col sm:space-x-0 w-full max-w-sm mx-auto mt-4">
                  <AlertDialogAction
                    onClick={handleComplete}
                    disabled={checkInMutation.isPending}
                    className="w-full h-11 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold font-poppins text-sm cursor-pointer transition-all duration-150 active:scale-[0.97] border border-transparent shadow-2xs m-0 sm:m-0"
                  >
                    {checkInMutation.isPending ? tCheckIn('completingCheckIn') : tCheckIn('yesCheckIn')}
                  </AlertDialogAction>
                  <AlertDialogCancel className="w-full h-11 rounded-full bg-secondary hover:bg-secondary-hover border border-border text-foreground font-medium font-poppins text-sm cursor-pointer transition-all duration-150 active:scale-[0.97] shadow-2xs m-0 sm:m-0">
                    {tReservations('noGoBack')}
                  </AlertDialogCancel>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      )}

      {/* Success Modal Overlay */}
      {isSuccess && (
        <div className="fixed inset-0 z-[9999] bg-black/10 supports-backdrop-filter:backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <ActionSuccessCard
            title={tCheckIn('checkInSuccessTitle')}
            description={
              <>
                {tCheckIn('checkInSuccessDesc', { guest: reservation.guest.fullName, room: reservation.room.number })}
              </>
            }
            buttonText={tCheckIn('backToFrontDesk')}
            onButtonClick={onComplete}
            imageSrc="/HD/image (3).png"
            className="w-full max-w-[500px]"
          />
        </div>
      )}

    </div>
  );
}


