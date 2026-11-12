// frontend/src/components/rooms/RoomTypeCard.tsx
'use client';

import React from 'react';
import Image from 'next/image';
import { Users, BedDouble, Pen } from 'lucide-react';
import { RoomTypeItem } from '@/types/room-types';
import { getAmenityIcon } from './AmenityCombobox';
import { useLocale, useTranslations } from 'next-intl';
import { formatCurrency } from '@/lib/i18n/formatters';

interface RoomTypeCardProps {
  roomType: RoomTypeItem;
  onEdit: (roomType: RoomTypeItem) => void;
}

export function RoomTypeCard({ roomType, onEdit }: RoomTypeCardProps) {
  const locale = useLocale();
  const t = useTranslations('RoomTypes');

  const hasFromPrice =
    roomType.fromPrice !== null &&
    roomType.fromPrice !== undefined &&
    roomType.fromPrice !== '';
  const formattedFromPrice = hasFromPrice ? formatCurrency(Number(roomType.fromPrice), locale) : null;
  const formattedCurrentPrice = roomType.currentPrice
    ? formatCurrency(Number(roomType.currentPrice), locale)
    : formattedFromPrice;

  const heroImage =
    roomType.coverImage ||
    roomType.images?.find((img) => img.isCover)?.url ||
    roomType.images?.[0]?.url ||
    null;

  return (
    <article className="w-full bg-white dark:bg-card rounded-2xl border border-border/70 shadow-md hover:shadow-lg transition-shadow duration-200 overflow-hidden flex flex-col lg:grid lg:grid-cols-[minmax(200px,240px)_1fr] xl:grid-cols-[minmax(220px,260px)_1fr] items-stretch font-poppins">
      {/* Left: Edge-to-Edge Hero Image or Clean Empty Placeholder */}
      <div className="relative w-full h-44 sm:h-48 lg:h-full min-h-[170px] bg-secondary/50 overflow-hidden shrink-0">
        {heroImage ? (
          <Image
            src={heroImage}
            alt={roomType.name}
            fill
            sizes="(max-width: 1024px) 100vw, 260px"
            className="object-cover transition-transform duration-300 hover:scale-105"
            priority={false}
          />
        ) : (
          <div className="w-full h-full min-h-[170px] flex flex-col items-center justify-center gap-2 p-6 bg-secondary/40 dark:bg-secondary/20 text-muted-foreground">
            <BedDouble className="w-10 h-10 opacity-30 text-foreground" />
            <span className="text-xs font-medium text-muted-foreground">No image</span>
          </div>
        )}
      </div>

      {/* Right: Fluid Content Area */}
      <div className="flex-1 flex flex-col justify-between p-4 sm:p-5 gap-3 min-w-0">
        {/* Top Header: Title, Badges & Styled Price Pill Container */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          {/* Title & Metadata */}
          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-base sm:text-lg lg:text-xl font-semibold text-foreground tracking-tight truncate">
                {roomType.name}
              </h3>
              <span
                className={`inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-medium border shrink-0 ${
                  roomType.active
                    ? 'bg-[#B9FBC0]/70 border-[#74C69D]/60 text-[#1B4332] dark:bg-emerald-950/60 dark:border-emerald-700/60 dark:text-emerald-300'
                    : 'bg-[#FEE2E2] border-[#FCA5A5] text-rose-800 dark:bg-rose-950/50 dark:border-rose-700/60 dark:text-rose-300'
                }`}
              >
                {roomType.active ? t('active') : t('deactivated')}
              </span>
            </div>

            {/* Guests and Rooms */}
            <div className="flex items-center gap-3 text-[11px] sm:text-xs font-normal text-foreground">
              <div className="flex items-center gap-1.5 shrink-0">
                <Users size={14} className="text-muted-foreground shrink-0" />
                <span>{t('guests', { count: roomType.capacity })}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <BedDouble size={14} className="text-muted-foreground shrink-0" />
                <span>{t('rooms', { count: roomType.roomsCount || 0 })}</span>
              </div>
            </div>
          </div>

          {/* Right: Styled Price Pill Container */}
          <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
            {!hasFromPrice ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F2F4F6] dark:bg-secondary/60 rounded-2xl text-xs text-muted-foreground font-medium">
                <span>{t('noRoomsAssigned') || 'No rooms assigned'}</span>
              </div>
            ) : roomType.isSeasonalPricingApplied ? (
              <>
                {/* Seasonal Badge */}
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 text-[11px] font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                  <span>{roomType.activeSeasonalPrice?.name || t('seasonalPricingApplied')}</span>
                </div>

                {/* Price Pill Container */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#F2F4F6] dark:bg-secondary/60 rounded-2xl text-sm">
                  <span className="font-normal text-muted-foreground">{t('from') || 'From'}:</span>
                  <span className="line-through text-muted-foreground/70 font-normal">
                    {formattedFromPrice} / night
                  </span>
                  <span className="font-semibold text-foreground">
                    {formattedCurrentPrice} / night
                  </span>
                </div>
              </>
            ) : (
              /* Standard Rate in Pill */
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#F2F4F6] dark:bg-secondary/60 rounded-2xl text-sm">
                <span className="font-normal text-muted-foreground">{t('from') || 'From'}:</span>
                <span className="font-semibold text-foreground">
                  {formattedFromPrice} / night
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Room Description */}
        <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed line-clamp-2 max-w-2xl">
          {roomType.description}
        </p>

        {/* Amenities Chips */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {roomType.amenities.map((amenity, idx) => {
            const label = typeof amenity === 'object' && amenity !== null ? amenity.label || amenity.key : String(amenity);
            return (
              <div
                key={typeof amenity === 'object' && amenity !== null ? amenity.key || idx : amenity}
                className="inline-flex items-center gap-1.5 px-3 py-1 sm:px-3.5 sm:py-1.5 bg-white dark:bg-secondary/40 border border-border/80 rounded-full text-[11px] sm:text-xs font-medium text-foreground shadow-2xs"
              >
                <span className="text-foreground shrink-0">{getAmenityIcon(label, 'w-3 h-3 sm:w-3.5 sm:h-3.5')}</span>
                <span>{label}</span>
              </div>
            );
          })}
        </div>

        {/* Bottom Row: Uploaded Thumbnails + Edit Button */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-1 mt-auto">
          {/* Gallery Thumbnails (only if uploaded images exist) */}
          {roomType.images && roomType.images.length > 0 ? (
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                {t('uploadedImages')}
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
                {roomType.images.slice(0, 6).map((img, idx) => (
                  <div
                    key={img.id || idx}
                    className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-[8px] overflow-hidden bg-secondary border border-border shrink-0 transition-transform hover:scale-105 cursor-pointer"
                  >
                    <Image
                      src={img.url}
                      alt={`${roomType.name} thumbnail ${idx + 1}`}
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div />
          )}

          {/* Edit Button */}
          <button
            type="button"
            onClick={() => onEdit(roomType)}
            className="group w-[115px] sm:w-[125px] h-[34px] sm:h-[36px] rounded-full border border-border/80 bg-secondary hover:bg-stone-200/75 dark:hover:bg-secondary/60 hover:border-stone-300/80 dark:hover:border-border text-foreground text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-all duration-200 active:scale-[0.98] cursor-pointer self-start sm:self-end shadow-2xs shrink-0"
          >
            <Pen
              size={13}
              strokeWidth={2}
              className="text-muted-foreground group-hover:text-foreground/85 group-hover:-rotate-6 transition-all duration-200 shrink-0"
            />
            <span className="transition-colors duration-200">{t('edit')}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
