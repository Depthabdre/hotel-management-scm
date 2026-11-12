'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { BadgeCheck } from 'lucide-react';
import { contactDemoSchema, ContactDemoFormData } from '@/lib/validations/contact';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';

export function ContactCTA() {
  const t = useTranslations('Landing');
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactDemoFormData>({
    resolver: zodResolver(contactDemoSchema),
    mode: 'onTouched',
  });

  const onSubmit = () => {
    setSubmitted(true);
  };

  return (
    <section id="contact" className="w-full bg-[#d9f99d]/10 dark:bg-card/40 py-12 sm:py-16 lg:py-24 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Mobile (< sm): 1-Column Vertically Stacked; Tablet (sm:) & Desktop (lg:): 2-Column Side-by-Side */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 lg:gap-12 items-center">
          
          {/* Column 1 (Left): Value Proposition & Checklist - Slides in from LEFT */}
          <motion.div
            initial={{ opacity: 0, x: -60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="space-y-3 sm:space-y-5 text-left"
          >
            <h2 className="text-xl sm:text-2xl lg:text-4xl font-semibold tracking-tight text-foreground leading-tight font-sans">
              {t('contactTitle')}
            </h2>
            
            <p className="text-xs sm:text-base lg:text-lg text-muted-foreground leading-relaxed font-sans">
              {t('contactSubtitle')}
            </p>

            {/* Checklist matching Figma node 3902:40088 */}
            <ul className="space-y-2 sm:space-y-3 pt-1 sm:pt-2 text-left">
              {[
                t('trialCheck'),
                t('supportCheck'),
                t('noSetupFeeCheck'),
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5 sm:gap-3 text-xs sm:text-sm lg:text-base font-semibold text-foreground font-sans">
                  <BadgeCheck className="h-4 w-4 sm:h-5 sm:w-5 text-[#365314] dark:text-primary shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Column 2 (Right): Form Card with Validation */}
          <motion.div
            initial={{ opacity: 0, x: 60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="w-full"
          >
            <div className="rounded-2xl sm:rounded-3xl border border-border bg-card p-5 sm:p-6 lg:p-8 shadow-2xl">
              
              <h3 className="text-sm sm:text-lg lg:text-xl font-semibold text-foreground tracking-tight mb-3 sm:mb-4 font-sans">
                {t('contactFormTitle')}
              </h3>

              {submitted ? (
                <div className="py-6 text-center space-y-2">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#F7FEE7] dark:bg-primary/20 border border-[#D9F99D] dark:border-primary/30 text-[#365314] dark:text-primary mb-2 shadow-2xs">
                    <BadgeCheck className="h-6 w-6 text-[#365314] dark:text-primary" />
                  </div>
                  <h4 className="text-base font-bold text-foreground font-sans">
                    {t('thankYouTitle')}
                  </h4>
                  <p className="text-xs text-muted-foreground font-sans">
                    {t('thankYouDescription')}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 sm:space-y-4" noValidate>
                  
                  {/* First Name Input */}
                  <div className="space-y-1 text-left">
                    <label className="text-xs font-medium text-foreground px-1 font-sans">
                      {t('firstNameLabel')}
                    </label>
                    <input
                      type="text"
                      placeholder={t('firstNamePlaceholder')}
                      {...register('firstName')}
                      className={`w-full rounded-full border bg-white dark:bg-card px-4 py-2.5 sm:py-3 text-xs sm:text-sm text-foreground outline-none transition-all font-sans ${
                        errors.firstName ? 'border-destructive focus:border-destructive focus:ring-2 focus:ring-destructive/30' : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/30'
                      }`}
                    />
                    {errors.firstName && (
                      <p className="text-[11px] text-destructive mt-1 font-sans px-2">
                        {errors.firstName.message}
                      </p>
                    )}
                  </div>

                  {/* Email Input */}
                  <div className="space-y-1 text-left">
                    <label className="text-xs font-medium text-foreground px-1 font-sans">
                      {t('emailLabel')}
                    </label>
                    <input
                      type="email"
                      placeholder={t('emailPlaceholder')}
                      {...register('email')}
                      className={`w-full rounded-full border bg-white dark:bg-card px-4 py-2.5 sm:py-3 text-xs sm:text-sm text-foreground outline-none transition-all font-sans ${
                        errors.email ? 'border-destructive focus:border-destructive focus:ring-2 focus:ring-destructive/30' : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/30'
                      }`}
                    />
                    {errors.email && (
                      <p className="text-[11px] text-destructive mt-1 font-sans px-2">
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  {/* Property Name Input */}
                  <div className="space-y-1 text-left">
                    <label className="text-xs font-medium text-foreground px-1 font-sans">
                      {t('propertyNameLabel')}
                    </label>
                    <input
                      type="text"
                      placeholder={t('propertyNamePlaceholder')}
                      {...register('propertyName')}
                      className={`w-full rounded-full border bg-white dark:bg-card px-4 py-2.5 sm:py-3 text-xs sm:text-sm text-foreground outline-none transition-all font-sans ${
                        errors.propertyName ? 'border-destructive focus:border-destructive focus:ring-2 focus:ring-destructive/30' : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/30'
                      }`}
                    />
                    {errors.propertyName && (
                      <p className="text-[11px] text-destructive mt-1 font-sans px-2">
                        {errors.propertyName.message}
                      </p>
                    )}
                  </div>

                  {/* Request Demo Button */}
                  <button
                    type="submit"
                    className="w-full rounded-full bg-primary py-3 sm:py-3.5 text-xs sm:text-sm font-semibold text-primary-foreground transition-all hover:bg-primary-hover active:scale-[0.98] cursor-pointer mt-2 shadow-xs font-sans"
                  >
                    {t('requestDemo')}
                  </button>
                </form>
              )}
            </div>
          </motion.div>

        </div>

      </div>
    </section>
  );
}
