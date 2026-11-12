'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import { DashboardGuidanceTour } from '@/components/dashboard/guidance/DashboardGuidanceTour';
import { ReactNode } from 'react';
import { usePathname } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import { getPageInfo } from '@/lib/config/navigation';

type NavKey =
  | 'dashboard'
  | 'rooms'
  | 'seasonalPricing'
  | 'reservations'
  | 'checkin'
  | 'housekeeping'
  | 'billing'
  | 'reports'
  | 'audit'
  | 'staff'
  | 'settings';

const getNavKeyForHref = (href: string): NavKey => {
  switch (href) {
    case '/dashboard': return 'dashboard';
    case '/rooms': return 'rooms';
    case '/seasonal-pricing': return 'seasonalPricing';
    case '/reservations': return 'reservations';
    case '/checkin': return 'checkin';
    case '/housekeeping': return 'housekeeping';
    case '/billing': return 'billing';
    case '/reports': return 'reports';
    case '/audit': return 'audit';
    case '/staff': return 'staff';
    case '/settings': return 'settings';
    default: return 'dashboard';
  }
};

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const tNav = useTranslations('Navigation');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const pathname = usePathname();

  const rawPageInfo = getPageInfo(pathname);
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length > 0 && ['en', 'am'].includes(segments[0].toLowerCase())) {
    segments.shift();
  }
  const normalizedPath = '/' + (segments[0] || 'dashboard');
  const navKey = getNavKeyForHref(normalizedPath);
  const pageTitle = tNav.has(navKey) ? tNav(navKey) : rawPageInfo.title;
  const subtitleKey = `${navKey}Subtitle` as Parameters<typeof tNav>[0];
  const pageSubtitle = tNav.has(subtitleKey) ? tNav(subtitleKey) : rawPageInfo.subtitle;

  return (
    <div className="flex h-screen w-screen bg-background overflow-hidden font-sans text-foreground relative">

      <Sidebar
        collapsed={isSidebarCollapsed}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0">
        <Header
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
        />

        <main className="flex-1 overflow-y-auto px-4 py-3 md:p-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <div className="mx-auto h-full max-w-7xl">
            {/* Mobile Page Identity Banner (<md) */}
            <div className="md:hidden flex flex-col justify-center pb-2 pt-1 mb-4">
              <h1 className="text-lg font-semibold text-foreground tracking-tight">
                {pageTitle}
              </h1>
              {pageSubtitle && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  {pageSubtitle}
                </p>
              )}
            </div>

            {children}
          </div>
        </main>
      </div>

      {/* Global Interactive Spotlight Tour Engine */}
      <DashboardGuidanceTour />

    </div>
  );
}
