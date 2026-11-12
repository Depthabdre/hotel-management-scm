// frontend/src/app/[locale]/(dashboard)/guests/[id]/page.tsx
'use client';

import React, { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { useRouter } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import { GuestProfileView } from '@/components/guests/GuestProfileView';

function GuestProfilePageContent() {
  const tGuests = useTranslations('Guests');
  const params = useParams();
  const router = useRouter();

  const guestId = Number(params.id);

  if (!guestId || isNaN(guestId)) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 py-20">
        <p className="text-muted-foreground font-semibold font-poppins">{tGuests('invalidGuestId')}</p>
        <button
          onClick={() => router.push('/reservations')}
          className="bg-primary px-6 py-2 rounded-full text-primary-foreground font-semibold font-poppins cursor-pointer hover:bg-primary-hover transition-colors shadow-2xs"
        >
          {tGuests('goBack')}
        </button>
      </div>
    );
  }

  return <GuestProfileView guestId={guestId} onClose={() => router.back()} />;
}

export default function GuestProfilePage() {
  const tGuests = useTranslations('Guests');
  return (
    <Suspense fallback={<div className="p-8 text-muted-foreground animate-pulse font-semibold font-poppins">{tGuests('loadingGuest')}</div>}>
      <GuestProfilePageContent />
    </Suspense>
  );
}

