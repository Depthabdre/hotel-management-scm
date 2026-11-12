'use client';

import { Globe, Mail } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function Footer() {
  const t = useTranslations('Landing');

  const footerLinks = [
    { label: t('privacyPolicy'), href: '#privacy' },
    { label: t('termsOfService'), href: '#terms' },
    { label: t('systemStatus'), href: '#status' },
    { label: t('contact'), href: '#contact' },
  ];

  return (
    <footer className="w-full bg-[#f5f5f4] dark:bg-card border-t border-border py-6 lg:py-8">
      {/* Reduced horizontal padding for tighter left-alignment */}
      <div className="mx-auto max-w-7xl px-2 sm:px-4 lg:px-6">
        
        {/* Main Row: Title (Left), Links (Center), Social Icons (Right) */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-6 text-center sm:text-left">
          
          {/* Left Column: Hillside Hotel Header */}
          <div>
            <h3 className="font-sans text-xl font-bold text-foreground">
              Hillside Hotel
            </h3>
          </div>

          {/* Center Column: Navigation Links */}
          <nav className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            {footerLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => {
                  if (link.href !== '#contact') {
                    e.preventDefault();
                  }
                }}
                className="text-xs sm:text-sm font-semibold text-foreground hover:text-primary transition-colors font-sans cursor-pointer"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right Column: Globe & Mail Raw Icons */}
          <div className="flex items-center justify-center gap-4">
            <a
              href="#contact"
              className="text-foreground hover:text-primary transition-colors p-1"
              aria-label="Website"
            >
              <Globe className="h-5 w-5" />
            </a>
            <a
              href="#contact"
              className="text-foreground hover:text-primary transition-colors p-1"
              aria-label="Email"
            >
              <Mail className="h-5 w-5" />
            </a>
          </div>

        </div>

        {/* Bottom Row: Copyright text at the bottom with small padding */}
        <div className="pt-4 mt-6 border-t border-border/60 text-center sm:text-left">
          <p className="text-xs sm:text-sm text-muted-foreground font-sans">
            © 2026 HillSide Hotel HMS Platform. {t('footerTagline')}
          </p>
        </div>

      </div>
    </footer>
  );
}
