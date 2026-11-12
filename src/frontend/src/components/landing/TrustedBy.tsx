'use client';

import { useTranslations } from 'next-intl';
import { 
  Compass, 
  Globe, 
  Tv, 
  Figma, 
  Home, 
  Music, 
  Monitor, 
  MessageSquare 
} from 'lucide-react';

export function TrustedBy() {
  const t = useTranslations('Landing');

  const partners = [
    { name: 'Discord', icon: MessageSquare },
    { name: 'Booking.com', icon: Globe },
    { name: 'Google', icon: Compass },
    { name: 'NETFLIX', icon: Tv },
    { name: 'Figma', icon: Figma },
    { name: 'airbnb', icon: Home },
    { name: 'Spotify', icon: Music },
    { name: 'Microsoft', icon: Monitor },
  ];

  // Duplicate for seamless infinite horizontal scrolling marquee
  const marqueePartners = [...partners, ...partners];

  return (
    <section className="w-full bg-card py-8 sm:py-12 overflow-hidden">
      {/* Header & Subtitle */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
        <div className="space-y-1 max-w-2xl mx-auto">
          <h3 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground font-sans">
            {t('trustedByTitle')}
          </h3>
          <p className="text-sm sm:text-base lg:text-lg font-medium text-muted-foreground font-sans">
            {t('trustedBySubtitle')}
          </p>
        </div>
      </div>

      {/* Modern Infinite Horizontal Marquee Ticker - Full Viewport Edge-to-Edge */}
      <div className="mt-8 relative w-full group overflow-hidden">
        {/* Soft Edge Gradient Fade Masks */}
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 z-10 w-12 sm:w-24 bg-gradient-to-r from-card via-card/70 to-transparent" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 z-10 w-12 sm:w-24 bg-gradient-to-l from-card via-card/70 to-transparent" />

        {/* Marquee Track: Smooth non-wrapping right-to-left scrolling track */}
        <div className="flex w-max items-center gap-8 sm:gap-12 lg:gap-16 animate-marquee group-hover:[animation-play-state:paused] flex-nowrap whitespace-nowrap py-2">
          {marqueePartners.map((partner, idx) => {
            const Icon = partner.icon;
            return (
              <div
                key={`${partner.name}-${idx}`}
                className="flex shrink-0 items-center gap-2.5 cursor-default transition-all duration-200 hover:scale-105"
              >
                <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-[#8eae51] dark:text-primary shrink-0 transition-colors" />
                <span className="font-sans font-bold text-base sm:text-lg lg:text-[20px] tracking-tight text-[#8eae51] dark:text-primary transition-colors">
                  {partner.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
