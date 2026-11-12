// frontend/src/components/guests/GuestProfileView.tsx
'use client';

import React from 'react';
import { useGuestDetailQuery } from '@/hooks/guests/useGuests';
import { useReservationsQuery } from '@/hooks/reservations/useReservations';
import { ArrowLeft, UserCircle2, Phone, Mail, Globe, Contact2, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ReservationStatus } from '@/types/reservations';
import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { formatReservationStatus, formatIdType, formatDate } from '@/lib/i18n/formatters';

interface GuestProfileViewProps {
  guestId: number;
  onClose: () => void;
}

export function GuestProfileView({ guestId, onClose }: GuestProfileViewProps) {
  const locale = useLocale();
  const tGuests = useTranslations('Guests');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');

  // Query 1: Retrieve guest personal profile details
  const { data: guestData, isLoading: isGuestLoading } = useGuestDetailQuery(guestId);

  // Query 2: Retrieve guest past bookings history filtered strictly by guestId
  const { data: historyData, isLoading: isHistoryLoading } = useReservationsQuery({
    guestId,
  });

  const guest = guestData?.data;
  const historyList = historyData?.data || [];

  // Helper to extract uppercase initials (e.g., "John Smith" -> "JS")
  const getInitials = (name: string = '') => {
    if (!name) return '??';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  // Modern, rounded pill status colors
  const getStatusBadgeClass = (status: ReservationStatus) => {
    switch (status) {
      case 'CONFIRMED':
        return 'bg-emerald-100 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300';
      case 'PENDING':
        return 'bg-amber-100 dark:bg-amber-950/70 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300';
      case 'CANCELLED':
        return 'bg-rose-100 dark:bg-rose-950/70 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300';
      case 'CHECKED_IN':
        return 'bg-purple-100 dark:bg-purple-950/70 border-purple-300 dark:border-purple-800 text-purple-800 dark:text-purple-300';
      case 'CHECKED_OUT':
        return 'bg-blue-100 dark:bg-blue-950/70 border-blue-300 dark:border-blue-800 text-blue-800 dark:text-blue-300';
      case 'NO_SHOW':
        return 'bg-secondary dark:bg-[#354141] border-border dark:border-[#485757] text-muted-foreground dark:text-neutral-300';
      default:
        return 'bg-secondary border-border text-foreground';
    }
  };

  const formatDisplayDate = (dateStr: string) => {
    return formatDate(dateStr, locale);
  };

  if (isGuestLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-20 text-muted-foreground font-semibold font-poppins animate-pulse">
        <span>{tGuests('loadingGuest')}</span>
      </div>
    );
  }

  if (!guest) {
    return (
      <div className="flex flex-col gap-4 p-6 items-center justify-center">
        <p className="text-muted-foreground font-semibold font-poppins">{tGuests('guestNotFound')}</p>
        <Button onClick={onClose} className="bg-primary text-primary-foreground px-6 py-2 rounded-full cursor-pointer hover:bg-primary-hover font-poppins">
          {tGuests('goBack')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 lg:h-full w-full max-w-[1000px] mx-auto animate-in fade-in zoom-in-95 duration-200">
      
      {/* Header Area with back arrow and initials avatar */}
      <div className="flex items-center gap-4 shrink-0 overflow-hidden">
        <button 
          onClick={onClose}
          className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
          title={tGuests('backToList')}
        >
          <ArrowLeft size={22} strokeWidth={2.5} />
        </button>

        {/* Initials Circle Indicator */}
        <div className="w-12 h-12 rounded-full bg-secondary border border-border flex items-center justify-center text-[15px] font-bold text-foreground shrink-0 font-poppins">
          {getInitials(guest.fullName)}
        </div>

        {/* Truncated Name with Hover Tooltip */}
        <div className="flex-1 min-w-0 font-poppins">
          <h2 
            className="text-[20px] lg:text-[24px] font-bold text-foreground truncate"
            title={guest.fullName}
          >
            {guest.fullName}
          </h2>
          <p className="text-[13px] text-muted-foreground font-medium truncate mt-0.5" title={guest.email || guest.phone}>
            {guest.email || guest.phone}
          </p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col gap-6 min-h-0">
        
        {/* Row 1: Profile Details & ID Card */}
        <div className={`grid gap-6 shrink-0 ${guest.idUrl ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
          {/* Contact Information Card */}
          <div className="w-full bg-card border border-border/60 rounded-[24px] p-7 shadow-sm">
            <h3 className="text-[16px] font-bold text-foreground mb-6 tracking-tight font-poppins">{tGuests('contactInformation')}</h3>
            <div className={`grid gap-6 ${guest.idUrl ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
              
              {/* Name */}
              <div className="flex items-center gap-4 font-poppins">
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0">
                  <UserCircle2 className="w-4 h-4 text-foreground" strokeWidth={2} />
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="text-[12px] font-semibold text-muted-foreground tracking-wide uppercase">{tGuests('fullName')}</span>
                  <span className="text-[14px] font-semibold text-foreground truncate" title={guest.fullName}>{guest.fullName}</span>
                </div>
              </div>

              {/* Phone */}
              <div className="flex items-center gap-4 font-poppins">
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4 text-foreground" strokeWidth={2} />
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="text-[12px] font-semibold text-muted-foreground tracking-wide uppercase">{tGuests('phoneNumber')}</span>
                  <span className="text-[14px] font-semibold text-foreground truncate" title={guest.phone}>{guest.phone}</span>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-center gap-4 font-poppins">
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4 text-foreground" strokeWidth={2} />
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="text-[12px] font-semibold text-muted-foreground tracking-wide uppercase">{tGuests('emailAddress')}</span>
                  <span className="text-[14px] font-semibold text-foreground truncate" title={guest.email || tGuests('notAvailable')}>{guest.email || tGuests('notAvailable')}</span>
                </div>
              </div>

              {/* Nationality */}
              <div className="flex items-center gap-4 font-poppins">
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0">
                  <Globe className="w-4 h-4 text-foreground" strokeWidth={2} />
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="text-[12px] font-semibold text-muted-foreground tracking-wide uppercase">{tGuests('nationality')}</span>
                  <span className="text-[14px] font-semibold text-foreground truncate" title={guest.nationality || tGuests('defaultNationality')}>{guest.nationality || tGuests('defaultNationality')}</span>
                </div>
              </div>

              {/* ID Type */}
              <div className="flex items-center gap-4 font-poppins">
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0">
                  <Contact2 className="w-4 h-4 text-foreground" strokeWidth={2} />
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="text-[12px] font-semibold text-muted-foreground tracking-wide uppercase">{tGuests('idType')}</span>
                  <span className="text-[14px] font-semibold text-foreground truncate" title={guest.idType ? formatIdType(guest.idType, tEnums) : tGuests('notAvailable')}>
                    {guest.idType ? formatIdType(guest.idType, tEnums) : tGuests('notAvailable')}
                  </span>
                </div>
              </div>

              {/* ID Code */}
              <div className="flex items-center gap-4 font-poppins">
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0">
                  <KeyRound className="w-4 h-4 text-foreground" strokeWidth={2} />
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="text-[12px] font-semibold text-muted-foreground tracking-wide uppercase">{tGuests('idCode')}</span>
                  <span className="text-[14px] font-semibold text-foreground truncate" title={guest.idCode || tGuests('notAvailable')}>{guest.idCode || tGuests('notAvailable')}</span>
                </div>
              </div>

            </div>
          </div>

          {/* ID Image Card (only rendered if idUrl exists) */}
          {guest.idUrl && (
            <div className="w-full bg-card border border-border/60 rounded-[24px] p-7 shadow-sm flex flex-col font-poppins">
              <h3 className="text-[16px] font-bold text-foreground mb-6 tracking-tight">{tGuests('idDocument')}</h3>
              <div className="flex-1 w-full rounded-xl overflow-hidden bg-secondary/40 border border-border relative min-h-[250px]">
                <Image 
                  src={guest.idUrl} 
                  alt={tGuests('idPhoto')}
                  fill
                  className="object-contain p-2"
                />
              </div>
            </div>
          )}
        </div>

        {/* Row 2: Reservation History Table */}
        <div className="flex-1 min-h-0 flex flex-col bg-card border border-border/60 rounded-[24px] shadow-sm overflow-hidden font-poppins">
          <div className="p-7 pb-0 shrink-0">
            <h3 className="text-[16px] font-bold text-foreground tracking-tight">{tGuests('reservationHistory')}</h3>
          </div>
          
          <div className="flex-1 overflow-y-auto overflow-x-auto p-4 sm:p-7 pt-0 sm:pt-0 scrollbar-hide">
            {isHistoryLoading ? (
              <div className="py-12 text-center text-[13px] text-muted-foreground font-medium animate-pulse">
                {tCommon('loading')}
              </div>
            ) : historyList.length === 0 ? (
              <div className="py-12 text-center text-[13px] text-muted-foreground font-medium">
                {tGuests('noHistory')}
              </div>
            ) : (
              <div className="min-w-[700px]">
                <table className="w-full text-left border-collapse table-fixed">
                  <thead className="sticky top-0 z-10">
                    <tr className="text-[13px] font-medium text-muted-foreground tracking-normal">
                      <th className="py-3.5 px-3 w-[15%] bg-secondary/70 border-b border-border font-medium">{tGuests('bookingId')}</th>
                      <th className="py-3.5 px-3 w-[15%] bg-secondary/70 border-b border-border font-medium">{tGuests('room')}</th>
                      <th className="py-3.5 px-3 w-[10%] bg-secondary/70 border-b border-border font-medium">{tGuests('nights')}</th>
                      <th className="py-3.5 px-3 w-[20%] bg-secondary/70 border-b border-border font-medium">{tGuests('checkIn')}</th>
                      <th className="py-3.5 px-3 w-[20%] bg-secondary/70 border-b border-border font-medium">{tGuests('checkOut')}</th>
                      <th className="py-3.5 px-3 w-[20%] bg-secondary/70 border-b border-border text-center font-medium">{tGuests('status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40 text-[13px] font-normal text-foreground">
                    {historyList.map((res) => (
                      <tr key={res.id} className="hover:bg-secondary/40 transition-colors group">
                        <td className="py-4 px-3 font-normal text-foreground truncate" title={`BI00${res.id}`}>
                          BI00{res.id}
                        </td>
                        <td className="py-4 px-3">
                          <div className="font-normal text-foreground truncate w-full" title={res.room.number}>
                            {res.room.number}
                          </div>
                        </td>
                        <td className="py-4 px-3 font-normal text-foreground truncate" title={res.nights.toString()}>
                          {res.nights}
                        </td>
                        <td className="py-4 px-3 font-normal text-foreground truncate" title={formatDisplayDate(res.checkIn)}>
                          {formatDisplayDate(res.checkIn)}
                        </td>
                        <td className="py-4 px-3 font-normal text-foreground truncate" title={formatDisplayDate(res.checkOut)}>
                          {formatDisplayDate(res.checkOut)}
                        </td>
                        <td className="py-4 px-3 text-center">
                          <span className={`inline-flex items-center justify-center w-full max-w-[120px] h-[28px] px-2 text-[11px] font-semibold rounded-full border truncate ${getStatusBadgeClass(res.status)}`} title={formatReservationStatus(res.status, tEnums)}>
                            {formatReservationStatus(res.status, tEnums)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}