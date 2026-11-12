'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { BadgeCheck, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';

export function Pricing() {
  const t = useTranslations('Landing');
  const [activeIndex, setActiveIndex] = useState(1);

  const plans = useMemo(
    () => [
      {
        id: 'basic',
        name: t('planBasicName'),
        tagline: t('planBasicTagline'),
        price: t('planBasicPrice'),
        period: t('planBasicPeriod'),
        popular: false,
        ctaText: t('planBasicCta'),
        ctaHref: '#contact',
        features: [
          { text: t('planBasicF1'), included: true },
          { text: t('planBasicF2'), included: true },
          { text: t('planBasicF3'), included: true },
          { text: t('planBasicF4'), included: true },
          { text: t('planBasicF5'), included: false },
          { text: t('planBasicF6'), included: false },
        ],
      },
      {
        id: 'pro',
        name: t('planProName'),
        tagline: t('planProTagline'),
        price: t('planProPrice'),
        period: t('planProPeriod'),
        popular: true,
        ctaText: t('planProCta'),
        ctaHref: '#contact',
        features: [
          { text: t('planProF1'), included: true },
          { text: t('planProF2'), included: true },
          { text: t('planProF3'), included: true },
          { text: t('planProF4'), included: true },
          { text: t('planProF5'), included: true },
          { text: t('planProF6'), included: true },
        ],
      },
      {
        id: 'enterprise',
        name: t('planEnterpriseName'),
        tagline: t('planEnterpriseTagline'),
        price: t('planEnterprisePrice'),
        period: t('planEnterprisePeriod'),
        popular: false,
        ctaText: t('planEnterpriseCta'),
        ctaHref: '#contact',
        features: [
          { text: t('planEnterpriseF1'), included: true },
          { text: t('planEnterpriseF2'), included: true },
          { text: t('planEnterpriseF3'), included: true },
          { text: t('planEnterpriseF4'), included: true },
          { text: t('planEnterpriseF5'), included: true },
          { text: t('planEnterpriseF6'), included: true },
        ],
      },
    ],
    [t]
  );

  return (
    <section id="pricing" className="w-full bg-[#d9f99d]/10 dark:bg-card/40 py-16 sm:py-20 lg:py-28 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center space-y-3 max-w-2xl mx-auto"
        >
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-foreground font-sans">
            {t('pricingTitle')}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed font-sans">
            {t('pricingSubtitle')}
          </p>
        </motion.div>

        {/* 1. DESKTOP VIEWPORT (md & above): 3-Column Grid coming from BOTTOM */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="hidden md:grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch max-w-6xl mx-auto mt-12 lg:mt-16"
        >
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative flex flex-col justify-between rounded-3xl p-8 transition-all duration-300 ${
                plan.popular
                  ? 'border-2 border-primary bg-card shadow-2xl scale-105 z-10'
                  : 'border border-border bg-card hover:border-primary/50 shadow-sm'
              }`}
            >
              {plan.popular && (
                <div className="absolute top-0 right-0 rounded-bl-2xl bg-primary px-4 py-1.5 text-[11px] font-bold tracking-wider text-primary-foreground uppercase font-sans">
                  {t('mostPopular')}
                </div>
              )}

              <div>
                <h3 className="text-xs font-bold tracking-wider text-[#365314] dark:text-primary uppercase font-sans">
                  {plan.name}
                </h3>
                <p className="text-xs text-muted-foreground mt-1.5 font-sans leading-relaxed">
                  {plan.tagline}
                </p>

                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-3xl lg:text-4xl font-black text-foreground tracking-tight font-sans">
                    {plan.price}
                  </span>
                  <span className="text-sm font-medium text-muted-foreground font-sans">
                    {plan.period}
                  </span>
                </div>

                <ul className="mt-8 space-y-4 border-t border-border/60 pt-6">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-3 text-sm font-sans">
                      {feature.included ? (
                        <BadgeCheck className="h-5 w-5 text-[#365314] dark:text-primary shrink-0" />
                      ) : (
                        <XCircle className="h-5 w-5 text-muted-foreground/40 shrink-0" />
                      )}
                      <span className={feature.included ? 'text-foreground font-medium' : 'text-muted-foreground/50 line-through'}>
                        {feature.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-4">
                <Link
                  href={plan.ctaHref}
                  className={`flex w-full items-center justify-center rounded-full py-3.5 text-sm font-semibold transition-all shadow-xs active:scale-95 font-sans cursor-pointer ${
                    plan.popular
                      ? 'bg-primary text-primary-foreground hover:bg-primary-hover border border-transparent'
                      : 'bg-secondary text-foreground hover:bg-neutral-200/80 dark:hover:bg-secondary/80 border border-border'
                  }`}
                >
                  {plan.ctaText}
                </Link>
              </div>
            </div>
          ))}
        </motion.div>

        {/* 2. MOBILE VIEWPORT (< md): Snap Carousel coming from BOTTOM */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="md:hidden mt-10"
        >
          <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory px-4 pb-6 pt-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`w-[85vw] sm:w-[340px] shrink-0 snap-center flex flex-col justify-between rounded-3xl p-6 transition-all duration-300 ${
                  plan.popular
                    ? 'border-2 border-primary bg-card shadow-lg'
                    : 'border border-border bg-card shadow-sm'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold tracking-wider text-[#365314] dark:text-primary uppercase font-sans">
                      {plan.name}
                    </h3>
                    {plan.popular && (
                      <span className="rounded-full bg-primary px-3 py-1 text-[10px] font-bold text-primary-foreground uppercase font-sans">
                        {t('mostPopular')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 font-sans leading-relaxed">
                    {plan.tagline}
                  </p>

                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="text-2xl font-black text-foreground tracking-tight font-sans">
                      {plan.price}
                    </span>
                    <span className="text-xs font-medium text-muted-foreground font-sans">
                      {plan.period}
                    </span>
                  </div>

                  <ul className="mt-6 space-y-3 border-t border-border/60 pt-4">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-2.5 text-xs font-sans">
                        {feature.included ? (
                          <BadgeCheck className="h-4 w-4 text-[#365314] dark:text-primary shrink-0" />
                        ) : (
                          <XCircle className="h-4 w-4 text-muted-foreground/40 shrink-0" />
                        )}
                        <span className={feature.included ? 'text-foreground font-medium' : 'text-muted-foreground/50 line-through'}>
                          {feature.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-2">
                  <Link
                    href={plan.ctaHref}
                    className={`flex w-full items-center justify-center rounded-full py-3 text-xs font-semibold transition-all shadow-xs active:scale-95 font-sans cursor-pointer ${
                      plan.popular
                        ? 'bg-primary text-primary-foreground hover:bg-primary-hover border border-transparent'
                        : 'bg-secondary text-foreground hover:bg-neutral-200/80 dark:hover:bg-secondary/80 border border-border'
                    }`}
                  >
                    {plan.ctaText}
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Pagination Dots */}
          <div className="flex justify-center items-center gap-2 mt-4">
            {plans.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setActiveIndex(idx)}
                aria-label={`Go to pricing slide ${idx + 1}`}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  activeIndex === idx ? 'w-8 bg-primary' : 'w-2.5 bg-muted-foreground/30'
                }`}
              />
            ))}
          </div>
        </motion.div>

      </div>
    </section>
  );
}
