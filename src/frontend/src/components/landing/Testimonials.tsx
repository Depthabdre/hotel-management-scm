'use client';

import { useState, useMemo } from 'react';
import { Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';

export function Testimonials() {
  const t = useTranslations('Landing');
  const [activeCardId, setActiveCardId] = useState<string | null>(null);

  const testimonials = useMemo(
    () => [
      {
        id: '1',
        stars: 5,
        quote: t('test1Quote'),
        author: t('test1Author'),
        role: t('test1Role'),
        hotel: t('test1Hotel'),
      },
      {
        id: '2',
        stars: 5,
        quote: t('test2Quote'),
        author: t('test2Author'),
        role: t('test2Role'),
        hotel: t('test2Hotel'),
      },
      {
        id: '3',
        stars: 5,
        quote: t('test3Quote'),
        author: t('test3Author'),
        role: t('test3Role'),
        hotel: t('test3Hotel'),
      },
      {
        id: '4',
        stars: 5,
        quote: t('test4Quote'),
        author: t('test4Author'),
        role: t('test4Role'),
        hotel: t('test4Hotel'),
      },
      {
        id: '5',
        stars: 5,
        quote: t('test1Quote'),
        author: t('test1Author'),
        role: t('test1Role'),
        hotel: t('test1Hotel'),
      },
    ],
    [t]
  );

  const marqueeItems = [...testimonials, ...testimonials];

  return (
    <section id="reviews" className="w-full bg-background py-16 sm:py-20 lg:py-28 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading & Review Ticker Container sliding from BOTTOM */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        >
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-foreground font-sans">
              {t('testimonialsTitle')}
            </h2>
            <p className="text-base sm:text-lg text-muted-foreground font-normal font-sans">
              {t('testimonialsSubtitle')}
            </p>
          </div>

          {/* Movable Review Ticker Container */}
          <div className="mt-12 lg:mt-16 relative w-full">
            
            {/* Marquee Track: Instantly freezes scrolling movement when any card inside is hovered */}
            <div className="flex w-max gap-8 py-4 animate-marquee">
              {marqueeItems.map((item, idx) => {
                const isSelected = activeCardId === item.id;
                const nameParts = item.author.trim().split(' ');
                const initials = nameParts.length >= 2 
                  ? `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase()
                  : item.author.slice(0, 2).toUpperCase();

                return (
                  <div
                    key={`${item.id}-${idx}`}
                    onClick={() => setActiveCardId(activeCardId === item.id ? null : item.id)}
                    className={`w-80 sm:w-[380px] shrink-0 cursor-pointer rounded-3xl border border-border p-8 bg-card transition-all duration-300 ${
                      isSelected
                        ? 'border-2 border-primary shadow-2xl scale-105 z-20 bg-card'
                        : 'shadow-md hover:border-primary/80 hover:scale-105 hover:shadow-xl hover:z-20'
                    }`}
                  >
                    {/* 5-Star Rating matching Figma #facc15 */}
                    <div className="flex items-center gap-1">
                      {Array.from({ length: item.stars }).map((_, i) => (
                        <Star key={i} className="h-5 w-5 fill-[#facc15] text-[#facc15]" />
                      ))}
                    </div>

                    {/* Quote matching Figma Poppins Italic */}
                    <p className="mt-6 text-base text-foreground leading-relaxed italic font-sans min-h-[96px]">
                      &ldquo;{item.quote}&rdquo;
                    </p>

                    {/* Author Details with Secondary Global CSS Avatar Background */}
                    <div className="mt-6 flex items-center gap-4 border-t border-border/60 pt-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-foreground font-bold text-sm shrink-0 border border-border">
                        {initials}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-foreground leading-none font-sans">
                          {item.author}
                        </h4>
                        <p className="text-xs text-muted-foreground mt-1 font-sans">
                          {item.role}, <span className="text-muted-foreground font-medium">{item.hotel}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>

      </div>
    </section>
  );
}
