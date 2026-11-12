'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';

interface HeroProps {
  locale?: string;
}

export function Hero({ locale = 'en' }: HeroProps) {
  const t = useTranslations('Landing');

  return (
    <section id="platform" className="relative w-full overflow-hidden bg-gradient-to-br from-[#faffe5] via-[#fbffe9] to-[#faffe7] dark:from-background dark:via-card/40 dark:to-background py-12 sm:py-16 md:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* DESKTOP LAYOUT (lg & above) */}
        <div className="hidden lg:flex flex-row items-center justify-between gap-6 relative">

          {/* Left Column */}
          <motion.div
            initial={{ opacity: 0, x: -60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="relative z-10 w-5/12 flex flex-col items-start text-left space-y-6 shrink-0"
          >
            <h1 className="text-4xl lg:text-[44px] font-semibold tracking-tight text-foreground leading-[1.15] font-sans">
              {t('heroTitle')}
            </h1>

            <p className="text-base lg:text-lg text-muted-foreground max-w-md font-normal leading-relaxed font-sans">
              {t('heroSubtitle')}
            </p>

            <div className="pt-2">
              <Link
                href={`/${locale}#contact`}
                className="inline-flex items-center justify-center gap-2.5 rounded-full bg-primary px-8 py-3.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary-hover shadow-xs active:scale-95 border border-transparent cursor-pointer"
              >
                <span>{t('requestDemo')}</span>
                <ArrowRight className="h-4 w-4 text-primary-foreground" />
              </Link>
            </div>
          </motion.div>

          {/* Right Column */}
          <motion.div
            initial={{ opacity: 0, x: 60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="relative z-0 w-7/12 -translate-x-8 lg:-translate-x-12 lg:ml-0 flex justify-start items-start"
          >
            <div className="relative w-full max-w-3xl scale-105 lg:scale-110">
              <Image
                src="/HD/image (1).png"
                alt="Horan HMS Dashboard Overview"
                width={1000}
                height={700}
                priority
                className="w-full h-auto object-contain drop-shadow-2xl rounded-2xl"
              />
            </div>
          </motion.div>

        </div>

        {/* TABLET LAYOUT (sm to lg) */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="hidden sm:flex lg:hidden relative -mx-4 sm:-mx-6 w-[calc(100%+2rem)] sm:w-[calc(100%+3rem)] aspect-[833/611] min-h-[500px] sm:min-h-[580px] max-h-[720px] items-center justify-center text-center p-8 sm:p-14"
        >
          {/* Centered Floating Content */}
          <div className="relative z-10 max-w-xl mx-auto space-y-6">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-foreground leading-tight font-sans">
              {t('heroTitle')}
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground max-w-md mx-auto font-normal leading-relaxed font-sans">
              {t('heroSubtitle')}
            </p>
            <div className="pt-2">
              <Link
                href={`/${locale}#contact`}
                className="inline-flex items-center justify-center gap-2.5 rounded-full bg-primary px-8 py-3.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary-hover shadow-xs active:scale-95 border border-transparent cursor-pointer"
              >
                <span>{t('requestDemo')}</span>
                <ArrowRight className="h-4 w-4 text-primary-foreground" />
              </Link>
            </div>
          </div>
        </motion.div>

        {/* MOBILE LAYOUT (< sm) */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="flex sm:hidden flex-col items-center text-center space-y-6"
        >
          <h1 className="text-2xl font-semibold tracking-tight text-foreground leading-tight font-sans">
            {t('heroTitle')}
          </h1>
          <p className="text-sm text-muted-foreground max-w-xs font-normal leading-relaxed font-sans">
            {t('heroSubtitle')}
          </p>
          <div className="pt-2 w-full">
            <Link
              href={`/${locale}#contact`}
              className="flex w-full items-center justify-center gap-2.5 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary-hover shadow-xs active:scale-95 border border-transparent cursor-pointer"
            >
              <span>{t('requestDemo')}</span>
              <ArrowRight className="h-4 w-4 text-primary-foreground" />
            </Link>
          </div>
        </motion.div>

      </div>
    </section>
  );
}
