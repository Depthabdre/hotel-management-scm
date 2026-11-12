// frontend/src/app/[locale]/(dashboard)/reservations/[id]/page.tsx
'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useRouter } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import { ReservationDetailsView } from '@/components/reservations/ReservationDetailsView';

export default function ReservationDetailsPage() {
  const tReservations = useTranslations('Reservations');
  const params = useParams();
  const router = useRouter();

  // Extract the ID from the URL params
  const reservationId = Number(params.id);

  // Fallback if ID is invalid
  if (!reservationId || isNaN(reservationId)) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <p className="text-muted-foreground font-semibold">{tReservations('invalidReservationId')}</p>
        <button 
          onClick={() => router.push('/reservations')}
          className="bg-primary hover:bg-primary-hover px-6 py-2 rounded-full text-primary-foreground font-semibold cursor-pointer shadow-2xs transition-all active:scale-[0.97]"
        >
          {tReservations('goBack')}
        </button>
      </div>
    );
  }

  // Handle closing/going back to the list
  const handleClose = () => {
    router.push('/reservations');
  };

  const handleOpenGuestProfile = (guestId: number) => {
    router.push(`/guests/${guestId}`);
  };

  return (
    <div className="flex flex-col h-full bg-transparent lg:bg-card p-0 lg:p-6 lg:rounded-[24px] lg:border lg:border-border lg:shadow-xs">
      <ReservationDetailsView 
        reservationId={reservationId} 
        onClose={handleClose} 
        onOpenGuestProfile={handleOpenGuestProfile} 
      />
    </div>
  );
}