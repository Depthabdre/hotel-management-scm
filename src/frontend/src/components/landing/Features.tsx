'use client';

import Image from 'next/image';
import { CalendarCheck, LayoutDashboard, Paintbrush, LineChart } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';

export function Features() {
  const t = useTranslations('Landing');

  const leftFeatures = [
    {
      id: 'booking',
      title: t('featureBookingTitle'),
      description: t('featureBookingDesc'),
      icon: CalendarCheck,
    },
    {
      id: 'dashboard',
      title: t('featureDashboardTitle'),
      description: t('featureDashboardDesc'),
      icon: LayoutDashboard,
    },
  ];

  const rightFeatures = [
    {
      id: 'housekeeping',
      title: t('featureHousekeepingTitle'),
      description: t('featureHousekeepingDesc'),
      icon: Paintbrush,
    },
    {
      id: 'analytics',
      title: t('featureAnalyticsTitle'),
      description: t('featureAnalyticsDesc'),
      icon: LineChart,
    },
  ];

  return (
    <section id="features" className="w-full bg-background py-16 sm:py-20 lg:py-28 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center space-y-3 max-w-3xl mx-auto"
        >
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-foreground font-sans">
            {t('featuresTitle')}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl mx-auto font-sans">
            {t('featuresSubtitle')}
          </p>
        </motion.div>

        {/* 1. DESKTOP VIEWPORT (lg & above): 3-column raw layout */}
        <div className="hidden lg:grid grid-cols-3 gap-10 lg:gap-12 items-center mt-16">
          
          {/* Left Column: Slides in from LEFT */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="flex flex-col gap-12 text-right"
          >
            {leftFeatures.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.id} className="flex items-start justify-end gap-5 group">
                  <div className="space-y-2">
                    <h4 className="text-lg font-bold text-foreground font-sans">
                      {item.title}
                    </h4>
                    <p className="text-sm text-muted-foreground leading-relaxed max-w-xs ml-auto font-sans">
                      {item.description}
                    </p>
                  </div>
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#F7FEE7] dark:bg-primary/20 border border-[#D9F99D] dark:border-primary/30 shadow-2xs transition-transform group-hover:scale-105">
                    <Icon className="h-6 w-6 text-[#365314] dark:text-primary" />
                  </div>
                </div>
              );
            })}
          </motion.div>

          {/* Center Column: Image slides in from BOTTOM */}
          <motion.div
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="flex justify-center items-center"
          >
            <div className="w-full max-w-md">
              <Image
                src="/images/image (1).png"
                alt="Horan HMS Features Illustration"
                width={426}
                height={466}
                priority
                className="w-full h-auto object-contain drop-shadow-md"
              />
            </div>
          </motion.div>

          {/* Right Column: Slides in from RIGHT */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="flex flex-col gap-12 text-left"
          >
            {rightFeatures.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.id} className="flex items-start justify-start gap-5 group">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#F7FEE7] dark:bg-primary/20 border border-[#D9F99D] dark:border-primary/30 shadow-2xs transition-transform group-hover:scale-105">
                    <Icon className="h-6 w-6 text-[#365314] dark:text-primary" />
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-lg font-bold text-foreground font-sans">
                      {item.title}
                    </h4>
                    <p className="text-sm text-muted-foreground leading-relaxed max-w-xs font-sans">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </motion.div>

        </div>

        {/* 2. TABLET VIEWPORT (sm to lg): 2-column layout */}
        <div className="hidden sm:grid lg:hidden grid-cols-2 gap-8 items-start mt-12">
          
          {/* Column 1: Left Features (Slides from LEFT) */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="flex flex-col gap-8 text-right"
          >
            {leftFeatures.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.id} className="flex items-start justify-end gap-4">
                  <div className="space-y-1.5">
                    <h4 className="text-base font-bold text-foreground font-sans">
                      {item.title}
                    </h4>
                    <p className="text-sm text-muted-foreground leading-relaxed font-sans">
                      {item.description}
                    </p>
                  </div>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F7FEE7] dark:bg-primary/20 border border-[#D9F99D] dark:border-primary/30 shadow-2xs">
                    <Icon className="h-6 w-6 text-[#365314] dark:text-primary" />
                  </div>
                </div>
              );
            })}
          </motion.div>

          {/* Column 2: Right Features + Image (Slides from RIGHT & BOTTOM) */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="flex flex-col gap-8"
          >
            <div className="flex justify-center items-center">
              <Image
                src="/images/image (1).png"
                alt="Horan HMS Features Illustration"
                width={360}
                height={360}
                priority
                className="w-full h-auto object-contain drop-shadow-md max-w-xs"
              />
            </div>

            {rightFeatures.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.id} className="flex items-start justify-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F7FEE7] dark:bg-primary/20 border border-[#D9F99D] dark:border-primary/30 shadow-2xs">
                    <Icon className="h-6 w-6 text-[#365314] dark:text-primary" />
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="text-base font-bold text-foreground font-sans">
                      {item.title}
                    </h4>
                    <p className="text-sm text-muted-foreground leading-relaxed font-sans">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </motion.div>

        </div>

        {/* 3. MOBILE VIEWPORT (< sm): Vertical Stack */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="flex sm:hidden flex-col gap-8 mt-10"
        >
          {/* Top 3D Illustration Image */}
          <div className="flex justify-center items-center mb-2">
            <Image
              src="/images/image (1).png"
              alt="Horan HMS Features Illustration"
              width={280}
              height={280}
              priority
              className="w-full h-auto object-contain drop-shadow-md max-w-[240px]"
            />
          </div>

          {[...leftFeatures, ...rightFeatures].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.id} className="flex items-start gap-4 p-5 rounded-2xl bg-card border border-border shadow-sm text-left">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F7FEE7] dark:bg-primary/20 border border-[#D9F99D] dark:border-primary/30 shadow-2xs">
                  <Icon className="h-6 w-6 text-[#365314] dark:text-primary" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-bold text-foreground font-sans">
                    {item.title}
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed font-sans">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </motion.div>

      </div>
    </section>
  );
}
