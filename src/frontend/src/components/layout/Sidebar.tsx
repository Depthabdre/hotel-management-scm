'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useAuthStore } from '@/store/auth.store';
import { DASHBOARD_LINKS } from '@/lib/config/navigation';
import { Link, usePathname, useRouter } from '@/i18n/routing';
import Cookies from 'js-cookie';
import { APP_CONSTANTS } from '@/lib/config/constants';
import {
  LayoutDashboard,
  BedDouble,
  BadgePercent,
  CalendarDays,
  KeyRound,
  Paintbrush,
  Banknote,
  LineChart,
  ScrollText,
  UsersRound,
  Settings,
  X,
  LogOut,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useLogoutMutation } from '@/hooks/useAuthMutations';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

import { SidebarSkeleton } from './SidebarSkeleton';

type NavKey =
  | 'dashboard'
  | 'rooms'
  | 'roomTypes'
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
    case '/rooms/types': return 'roomTypes';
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

// Icons matched to the Figma design
const getIconForPath = (href: string) => {
  switch (href) {
    case '/dashboard':
      return <LayoutDashboard size={16} />;

    case '/rooms':
      return <BedDouble size={16} />;

    case '/seasonal-pricing':
      return <BadgePercent size={16} />;

    case '/reservations':
      return <CalendarDays size={16} />;

    case '/checkin':
      return <KeyRound size={16} />;

    case '/housekeeping':
      return <Paintbrush size={16} />;

    case '/billing':
      return <Banknote size={16} />;

    case '/reports':
      return <LineChart size={16} />;

    case '/audit':
      return <ScrollText size={16} />;

    case '/staff':
      return <UsersRound size={16} />;

    case '/settings':
      return <Settings size={16} />;

    default:
      return <LayoutDashboard size={16} />;
  }
};

interface SidebarProps {
  collapsed?: boolean;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export default function Sidebar({
  collapsed = false,
  isMobileOpen: controlledMobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [hasMounted, setHasMounted] = useState(false);
  const user = useAuthStore((state) => state.user);
  const pathname = usePathname();
  const [uncontrolledMobileOpen, setUncontrolledMobileOpen] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const router = useRouter();

  const isMobileOpen = controlledMobileOpen !== undefined ? controlledMobileOpen : uncontrolledMobileOpen;
  const handleCloseMobile = useCallback(() => {
    if (onCloseMobile) {
      onCloseMobile();
    } else {
      setUncontrolledMobileOpen(false);
    }
  }, [onCloseMobile]);

  const { mutateAsync: logoutMutation } = useLogoutMutation();
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const logout = useAuthStore((state) => state.logout);

  const [isRoomsOpen, setIsRoomsOpen] = useState(() => pathname.startsWith('/rooms'));

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHasMounted(true);
  }, []);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (pathname.startsWith('/rooms')) {
      setIsRoomsOpen(true);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [pathname]);

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await logoutMutation(refreshToken);
      } else {
        logout();
        Cookies.remove(APP_CONSTANTS.AUTH_COOKIE_KEY, { path: '/' });
      }
    } catch {
      // Fallback is handled inside mutation hook, but just in case
    }
    router.push('/login');
  };

  useEffect(() => {
    if (!isMobileOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleCloseMobile();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isMobileOpen, handleCloseMobile]);

  const tNav = useTranslations('Navigation');
  const tAuth = useTranslations('Auth');
  const tCommon = useTranslations('Common');

  if (!hasMounted || !user) {
    return <SidebarSkeleton collapsed={collapsed} role={user?.role} />;
  }

  const visibleLinks = DASHBOARD_LINKS.filter((link) =>
    link.allowedRoles.includes(user.role)
  );

  const renderSidebarContent = () => (
    <>
      {/* Brand Header */}
      <div
        className={`flex items-center pb-2 ${collapsed
          ? 'justify-center pt-4 pb-2 px-3'
          : 'justify-start pt-6 pb-4 px-4 gap-3'
          }`}
      >
        <div
          className={`${collapsed ? 'size-10' : 'size-16'
            } flex items-center justify-center shrink-0`}
        >
          <Image
            src="/images/Theme/newLogo.png"
            alt="innFlow Logo"
            width={collapsed ? 40 : 72}
            height={collapsed ? 40 : 72}
            className="h-full w-full object-contain"
            priority
          />
        </div>
        {!collapsed && (
          <span className="text-lg font-normal text-foreground tracking-tight select-none">
            innFlow
          </span>
        )}
      </div>

      {/* Navigation */}
      <TooltipProvider delayDuration={80}>
        <nav data-tour="sidebar-nav" className={`flex-1 overflow-y-auto ${collapsed ? 'px-3' : 'px-4'} py-2 flex flex-col gap-2 scrollbar-hide`}>
          {visibleLinks.map((link) => {
            const isRoomsLink = link.href === '/rooms';
            const isRoomTypesActive = pathname.startsWith('/rooms/types');
            const isRoomsUnitActive = pathname === '/rooms' || (pathname.startsWith('/rooms') && !isRoomTypesActive);

            const isActive = isRoomsLink
              ? isRoomsUnitActive
              : pathname === link.href || pathname.startsWith(link.href + '/');

            const isSettings =
              link.href === '/settings' ||
              link.label.toLowerCase() === 'settings';

            const navKey = getNavKeyForHref(link.href);
            const navLabel = tNav(navKey) || link.label;

            if (isRoomsLink && !collapsed) {
              return (
                <div key={link.href} className="flex flex-col gap-1">
                  <div
                    className={`flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-medium rounded-[24px] transition-all duration-200 ${isRoomsUnitActive
                      ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                      : 'bg-secondary text-foreground hover:bg-neutral-200/80 dark:hover:bg-secondary/80'
                      }`}
                  >
                    <Link
                      href="/rooms"
                      data-tour="sidebar-link-rooms"
                      onClick={handleCloseMobile}
                      className="flex-1 flex items-center gap-3 cursor-pointer select-none"
                    >
                      <span
                        className={`flex items-center justify-center w-4 h-4 ${isRoomsUnitActive ? 'text-primary-foreground' : 'text-foreground/80'
                          }`}
                      >
                        <BedDouble size={16} />
                      </span>
                      <span>{navLabel}</span>
                    </Link>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsRoomsOpen((prev) => !prev);
                      }}
                      className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
                      aria-label="Toggle Room sub-menu"
                    >
                      {isRoomsOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </button>
                  </div>

                  {isRoomsOpen && (
                    <div className="flex flex-col pl-4 pt-0.5 animate-in fade-in slide-in-from-top-1 duration-150">
                      <Link
                        href="/rooms/types"
                        data-tour="sidebar-link-room-types"
                        onClick={handleCloseMobile}
                        className={`flex items-center gap-2.5 py-1.5 px-3 rounded-full text-xs font-medium transition-all duration-150 ${isRoomTypesActive
                          ? 'text-foreground font-semibold bg-secondary/80 shadow-2xs'
                          : 'text-muted-foreground hover:text-foreground'
                          }`}
                      >
                        <span className="w-3.5 h-3.5 border-b-2 border-l-2 border-primary -mt-1 ml-1 rounded-bl-[4px] shrink-0" />
                        <span>{tNav('roomTypes')}</span>
                      </Link>
                    </div>
                  )}
                </div>
              );
            }

            const linkElement = (
              <Link
                href={link.href}
                data-tour={`sidebar-link-${navKey}`}
                onClick={handleCloseMobile}
                className={`flex items-center ${collapsed ? 'justify-center size-10.5 mx-auto rounded-full' : 'gap-3 px-3.5 py-2.5 rounded-[24px]'
                  } text-sm font-medium transition-all duration-200 active:scale-[0.98] ${isActive
                    ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                    : 'bg-secondary text-foreground hover:bg-neutral-200/80 dark:hover:bg-secondary/80'
                  }`}
                aria-label={navLabel}
              >
                <span
                  className={`flex items-center justify-center w-4 h-4 ${isActive ? 'text-primary-foreground' : 'text-foreground/80'
                    }`}
                >
                  {getIconForPath(link.href)}
                </span>

                {!collapsed && <span>{navLabel}</span>}
              </Link>
            );

            return (
              <React.Fragment key={link.href}>
                {/* Divider before Settings */}
                {isSettings && (
                  <div className="px-2 my-2">
                    <hr className="border-border" />
                  </div>
                )}

                {collapsed ? (
                  <Tooltip>
                    <TooltipTrigger asChild>{linkElement}</TooltipTrigger>
                    <TooltipContent
                      side="right"
                      align="center"
                      sideOffset={12}
                      className="bg-card text-foreground border border-border/80 shadow-lg font-sans text-xs font-semibold px-3 py-1.5 rounded-xl z-50 flex items-center gap-2"
                    >
                      <span>{navLabel}</span>
                      {isActive && <span className="size-1.5 rounded-full bg-primary" />}
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  linkElement
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </TooltipProvider>

      {/* Footer */}
      {!collapsed && (
        <div className="p-6 mt-auto border-t border-border">
          <span className="text-[11px] font-medium text-muted-foreground block w-full">
            © 2026 Hill Side Hotel System
          </span>
        </div>
      )}
    </>
  );

  return (
    <>
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 animate-in fade-in duration-200">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={handleCloseMobile}
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
          />

          <aside className="relative w-[min(82vw,320px)] h-full bg-sidebar text-foreground flex flex-col rounded-r-3xl shadow-2xl overflow-hidden animate-in slide-in-from-left duration-200">
            <button
              type="button"
              onClick={handleCloseMobile}
              aria-label="Close navigation menu"
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-secondary hover:bg-neutral-200/80 dark:hover:bg-secondary/80 text-foreground flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
            >
              <X size={18} strokeWidth={2.5} />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      <aside className={`hidden lg:flex ${collapsed ? 'w-[72px]' : 'w-60'} h-full bg-sidebar text-foreground flex-col border-r border-border transition-all duration-200`}>
        {renderSidebarContent()}
      </aside>

      <AlertDialog open={isLogoutConfirmOpen} onOpenChange={setIsLogoutConfirmOpen}>
        <AlertDialogContent onOpenAutoFocus={(e) => e.preventDefault()}>
          <div className="w-11 h-11 rounded-full bg-red-500/10 dark:bg-red-500/15 text-red-500 dark:text-red-400 flex items-center justify-center mb-1">
            <LogOut size={20} strokeWidth={2} />
          </div>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {tAuth('logoutConfirmTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {tAuth('logoutConfirmDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-10 px-6 rounded-full border border-border bg-background hover:bg-secondary text-foreground font-medium text-sm transition-colors cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
              {tCommon('cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleLogout}
              className="h-10 px-6 rounded-full bg-red-500 hover:bg-red-600 active:bg-red-700 text-white font-medium text-sm shadow-xs transition-all active:scale-[0.98] cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              {tAuth('logoutConfirmAction')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}