'use client';

import React from 'react';
import { Reservation } from '@/types/reservations';
import { CircleAlert, CircleUserRound } from 'lucide-react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { useLocale, useTranslations } from 'next-intl';
import { formatReservationStatus, formatDate } from '@/lib/i18n/formatters';

interface VerifyGuestStepProps {
  reservation: Reservation;
  onNext: () => void;
  onBack: () => void;
}

export function VerifyGuestStep({ reservation, onNext, onBack }: VerifyGuestStepProps) {
  const locale = useLocale();
  const tCheckIn = useTranslations('CheckIn');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');

  const formatDisplayDate = (dateStr: string) => {
    return formatDate(dateStr, locale);
  };

  return (
    <div className="bg-card rounded-[var(--radius-large)] shadow-card-shadow flex flex-1 flex-col max-h-[calc(100vh-14rem)] overflow-hidden p-5 lg:p-8 animate-in fade-in slide-in-from-top-2 duration-200 font-poppins">

      {/* 2-Column Grid Layout */}
      <div className="flex-1 grid lg:grid-cols-[6fr_4fr] gap-4 min-h-0 overflow-hidden">

        {/* Left: Content */}
        <div className="min-h-0 overflow-y-auto scrollbar-hide pr-2">
          <div className="flex flex-col gap-6">

            {/* Row 1: Reservation Status */}
            <div className="flex items-center gap-4 shrink-0">
              <h3 className="text-text-md font-bold text-foreground font-poppins">
                {tCheckIn('reservationNumber', { id: reservation.id })}
              </h3>
              <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/60 rounded-full text-xsmall font-bold truncate">
                {formatReservationStatus(reservation.status, tEnums)}
              </span>
            </div>

            {/* Guest Information Card */}
            <div className="bg-secondary/40 rounded-3xl shadow-sm border border-border/50 p-5 lg:p-6 w-full shrink-0">
              <div className="flex items-center gap-2 mb-6 text-foreground">
                <CircleUserRound size={24} />
                <h4 className="text-sm font-semibold leading-5 font-poppins">{tCheckIn('guestInformation')}</h4>
              </div>

              <div className="flex flex-col gap-5 mt-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-normal leading-none text-muted-foreground font-poppins">{tCheckIn('name')}</span>
                  <span className="text-xs font-medium leading-none text-foreground font-poppins text-right">{reservation.guest.fullName}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-normal leading-none text-muted-foreground font-poppins">{tCheckIn('phone')}</span>
                  <span className="text-xs font-medium leading-none text-foreground font-poppins text-right">{reservation.guest.phone}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-normal leading-none text-muted-foreground font-poppins">{tCheckIn('email')}</span>
                  {reservation.guest.email ? (
                    <span className="text-xs font-medium leading-none text-foreground font-poppins text-right">{reservation.guest.email}</span>
                  ) : (
                    <span className="text-xs italic leading-none text-muted-foreground/70 font-poppins text-right">{tCheckIn('notProvided')}</span>
                  )}
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-normal leading-none text-muted-foreground font-poppins">{tCheckIn('idNumber')}</span>
                  <span className="text-xs font-medium leading-none text-foreground font-poppins text-right">
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {(reservation.guest as any).idDocumentNumber || <span className="italic text-muted-foreground/70">{tCheckIn('notProvided')}</span>}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-normal leading-none text-muted-foreground font-poppins">{tCheckIn('tableCheckIn')}</span>
                  <span className="text-xs font-medium leading-none text-foreground font-poppins text-right">{formatDisplayDate(reservation.checkIn)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-normal leading-none text-muted-foreground font-poppins">{tCheckIn('tableCheckOut')}</span>
                  <span className="text-xs font-medium leading-none text-foreground font-poppins text-right">{formatDisplayDate(reservation.checkOut)}</span>
                </div>
              </div>
            </div>

            {/* Verification Prompt */}
            <div className="flex items-center gap-2.5 p-3.5 bg-[#F7FEE7] dark:bg-primary/15 border border-[#D9F99D] dark:border-primary/30 rounded-2xl shrink-0 shadow-2xs">
              <CircleAlert size={18} strokeWidth={1.5} className="text-foreground dark:text-primary shrink-0" />
              <p className="text-xs sm:text-sm text-foreground font-poppins font-normal leading-relaxed">
                {tCheckIn('verificationPrompt')}
              </p>
            </div>

          </div>
        </div>

        {/* Right: Image + desktop buttons */}
        <div className="hidden lg:flex flex-col">
          <div className="flex-1 relative min-h-0">
            <Image
              src="/images/ReservationPeople.png"
              alt="Check-in Verification Illustration"
              fill
              className="object-contain p-4"
              priority
            />
          </div>
          <div className="shrink-0 flex items-center justify-center gap-3 pt-4">
            <Button
              onClick={onBack}
              className="flex-1 h-10 rounded-full bg-secondary hover:bg-secondary-hover border border-border text-foreground text-sm font-medium font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] shadow-2xs"
            >
              {tCommon('previous')}
            </Button>
            <Button
              onClick={onNext}
              className="flex-1 h-10 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] border border-transparent shadow-2xs"
            >
              {tCheckIn('verifyAndContinue')}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile buttons */}
      <div className="lg:hidden shrink-0 flex items-center justify-end gap-3 pt-4 mt-auto">
        <Button
          onClick={onBack}
          className="h-10 px-5 rounded-full bg-secondary hover:bg-secondary-hover border border-border text-foreground text-sm font-medium font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] shadow-2xs"
        >
          {tCommon('previous')}
        </Button>
        <Button
          onClick={onNext}
          className="h-10 px-5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] border border-transparent shadow-2xs"
        >
          {tCheckIn('verifyAndContinue')}
        </Button>
      </div>

    </div>
  );
}

