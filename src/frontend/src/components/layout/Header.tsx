// frontend/src/components/layout/Header.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { Link, usePathname, useRouter } from '@/i18n/routing';
import Cookies from 'js-cookie';
import { APP_CONSTANTS } from '@/lib/config/constants';
import { useLogoutMutation } from '@/hooks/useAuthMutations';
import { useTheme } from 'next-themes';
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
import {
  PanelLeft, Menu, Search, Sun, Moon, Laptop, ChevronDown, Settings, LogOut,
  LayoutDashboard, BedDouble, BadgePercent, CalendarDays, KeyRound, Paintbrush,
  Banknote, LineChart, ScrollText, UsersRound, Plus, User, Check, X, HelpCircle,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { Command as CommandPrimitive } from 'cmdk';
import { DASHBOARD_LINKS, getPageInfo } from '@/lib/config/navigation';
import { useTranslations } from 'next-intl';
import NotificationDropdown from '@/components/notifications/NotificationDropdown';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { formatRole } from '@/lib/i18n/formatters';
import { useGuidanceStore } from '@/components/guidance/useGuidanceStore';
import { TourPageKey } from '@/types/guidance';

const getTourPageKeyFromPathname = (path: string): TourPageKey => {
  const segments = path.split('/').filter(Boolean);
  if (segments.length > 0 && ['en', 'am'].includes(segments[0].toLowerCase())) {
    segments.shift();
  }
  const mainSegment = segments[0] || 'dashboard';
  switch (mainSegment) {
    case 'dashboard': return 'DASHBOARD';
    case 'rooms': return 'ROOMS';
    case 'seasonal-pricing': return 'SEASONAL_PRICING';
    case 'reservations': return 'RESERVATIONS';
    case 'checkin': return 'CHECKIN';
    case 'housekeeping': return 'HOUSEKEEPING';
    case 'billing': return 'BILLING';
    case 'reports': return 'REPORTS';
    case 'staff': return 'STAFF';
    default: return 'DASHBOARD';
  }
};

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

const getNavIcon = (href: string) => {
  switch (href) {
    case '/dashboard': return <LayoutDashboard size={15} />;
    case '/rooms': return <BedDouble size={15} />;
    case '/seasonal-pricing': return <BadgePercent size={15} />;
    case '/reservations': return <CalendarDays size={15} />;
    case '/checkin': return <KeyRound size={15} />;
    case '/housekeeping': return <Paintbrush size={15} />;
    case '/billing': return <Banknote size={15} />;
    case '/reports': return <LineChart size={15} />;
    case '/audit': return <ScrollText size={15} />;
    case '/staff': return <UsersRound size={15} />;
    case '/settings': return <Settings size={15} />;
    default: return <LayoutDashboard size={15} />;
  }
};

interface HeaderProps {
  isSidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onToggleMobileSidebar?: () => void;
}

export default function Header({
  isSidebarCollapsed,
  onToggleSidebar,
  onToggleMobileSidebar,
}: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const [openCommand, setOpenCommand] = useState(false);
  const commandRef = useRef<HTMLDivElement>(null);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);

  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const { mutateAsync: logoutMutation } = useLogoutMutation();
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await logoutMutation(refreshToken);
      } else {
        logout();
        Cookies.remove(APP_CONSTANTS.AUTH_COOKIE_KEY, { path: '/' });
      }
    } catch {
      // Fallback handled in mutation hook
    }
    router.push('/login');
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpenCommand((open) => {
          if (!open) {
            setTimeout(() => {
              document.querySelector<HTMLInputElement>('[data-slot="command-input"]')?.focus();
            }, 0);
          }
          return !open;
        });
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (commandRef.current && !commandRef.current.contains(event.target as Node)) {
        setOpenCommand(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const runCommand = (command: () => void) => {
    setOpenCommand(false);
    command();
  };

  const tNav = useTranslations('Navigation');
  const tAuth = useTranslations('Auth');
  const tCommon = useTranslations('Common');
  const tHeader = useTranslations('Header');
  const tEnums = useTranslations('Enums');
  const tGuidance = useTranslations('Guidance');
  const { startTour } = useGuidanceStore();
  const currentTourPageKey = getTourPageKeyFromPathname(pathname);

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

  const initials = user
    ? `${(user.firstName?.[0] ?? '')}${(user.lastName?.[0] ?? '')}`.toUpperCase()
    : 'U';

  const userRole = user?.role;
  const canBook = userRole && ['OWNER', 'MANAGER', 'FRONT_DESK', 'ADMIN'].includes(userRole);
  const canCheckin = userRole && ['OWNER', 'MANAGER', 'FRONT_DESK', 'ADMIN'].includes(userRole);
  const canCreateInvoice = userRole && ['OWNER', 'ACCOUNTANT', 'ADMIN'].includes(userRole);
  const canCreateTask = userRole && ['OWNER', 'MANAGER', 'HOUSE_KEEPING', 'ADMIN'].includes(userRole);
  const canStaff = userRole && ['OWNER', 'MANAGER', 'ADMIN'].includes(userRole);
  const canReports = userRole && ['OWNER', 'MANAGER', 'ACCOUNTANT', 'ADMIN'].includes(userRole);
  const canAudit = userRole && ['OWNER', 'MANAGER', 'ADMIN'].includes(userRole);
  const canPricing = userRole && ['OWNER', 'MANAGER', 'ADMIN'].includes(userRole);
  const canSettings = userRole && ['OWNER', 'MANAGER', 'FRONT_DESK', 'HOUSE_KEEPING', 'ACCOUNTANT', 'ADMIN'].includes(userRole);

  const visibleNavLinks = DASHBOARD_LINKS.filter((link) =>
    userRole ? link.allowedRoles.includes(userRole) : false
  );

  return (
    <header className="flex h-14 sm:h-14 md:h-16 shrink-0 items-center justify-between border-b border-border bg-card/90 backdrop-blur-md pl-2 pr-3.5 sm:pr-5 md:pr-6 sticky top-0 z-50 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      {/* Left Section: Menu Toggle & Title Hierarchy */}
      <div className="flex items-center gap-2 sm:gap-2.5 md:gap-3 min-w-0">
        {/* Mobile Menu Toggle (<lg) */}
        <button
          type="button"
          onClick={onToggleMobileSidebar || onToggleSidebar}
          aria-label="Open navigation menu"
          className="flex lg:hidden size-8.5 aspect-square shrink-0 items-center justify-center rounded-full bg-secondary hover:bg-accent border border-border text-foreground transition-all active:scale-95 cursor-pointer"
        >
          <Menu size={16} strokeWidth={2.4} />
        </button>

        {/* Desktop Sidebar Collapse Toggle (>=lg) */}
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={isSidebarCollapsed ? tNav('expandSidebar') : tNav('collapseSidebar')}
          className="hidden lg:flex size-8 aspect-square shrink-0 items-center justify-center rounded-lg text-foreground hover:bg-secondary transition-colors active:scale-95 cursor-pointer"
        >
          <PanelLeft size={18} />
        </button>

        {/* Page Title & Subtitle: Completely hidden on mobile (<md), Title on md, Title+Subtitle on lg */}
        <div className="hidden md:flex flex-col justify-center min-w-0 py-0.5">
          <h1 className="truncate text-xs md:text-sm lg:text-base leading-tight font-medium text-foreground">
            {pageTitle}
          </h1>
          {pageSubtitle && (
            <p className="hidden lg:block text-xs text-muted-foreground font-normal leading-normal mt-0.5 pb-0.5 truncate">
              {pageSubtitle}
            </p>
          )}
        </div>
      </div>

      {/* Right Section: Compact Utilities & User Profile */}
      <div className="flex items-center gap-2 sm:gap-2.5 md:gap-3 lg:gap-3.5 shrink-0">
        {/* Quick Search Trigger */}
        <div data-tour="header-search">
          {/* Mobile Search Button (<md) */}
          <button
            type="button"
            onClick={() => setOpenCommand(true)}
            aria-label="Open search"
            className="flex md:hidden size-9 aspect-square shrink-0 items-center justify-center rounded-full bg-secondary hover:bg-accent border border-border text-foreground active:scale-95 transition-all cursor-pointer"
          >
            <Search size={16} strokeWidth={2.2} />
          </button>

          {/* Desktop Search Trigger Bar (>=md) */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => setOpenCommand(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setOpenCommand(true);
              }
            }}
            className="hidden md:flex items-center relative w-44 lg:w-56 h-9 rounded-full border border-border bg-secondary hover:border-ring/40 px-3 cursor-pointer transition-colors"
          >
            <Search size={15} strokeWidth={2} className="text-muted-foreground shrink-0 mr-2" />
            <span className="text-xs text-muted-foreground truncate select-none flex-1">
              {tCommon('search')}
            </span>
            <kbd className="pointer-events-none inline-flex h-4.5 select-none items-center gap-0.5 rounded border border-border bg-card px-1.5 font-mono text-[9px] font-medium text-muted-foreground">
              <span className="text-[10px]">⌘</span>K
            </kbd>
          </div>
        </div>

        {/* Global Command Palette / Search Modal */}
        {openCommand && (
          <div className="fixed top-14 md:top-16 inset-x-0 bottom-0 z-40 bg-black/5 dark:bg-black/25 backdrop-blur-[2px] flex items-start justify-center pt-2 sm:pt-3 px-3 sm:px-4 animate-in fade-in-0 duration-150">
            <div
              ref={commandRef}
              className="w-full max-w-xl rounded-2xl border border-border/80 bg-card text-card-foreground shadow-2xl overflow-hidden animate-in slide-in-from-top-2 duration-150 flex flex-col max-h-[calc(100vh-4.5rem)] md:max-h-[calc(100vh-5.5rem)]"
            >
              <Command className="bg-transparent flex-1 flex flex-col overflow-hidden" shouldFilter={true}>
                {/* Search Header */}
                <div className="flex items-center border-b border-border/80 px-3.5 py-2.5 shrink-0 gap-2">
                  <Search size={18} strokeWidth={2} className="text-muted-foreground shrink-0" />
                  <CommandPrimitive.Input
                    data-slot="command-input"
                    placeholder={tHeader('searchCommandPlaceholder')}
                    className="flex-1 bg-transparent py-1 text-sm outline-none placeholder:text-muted-foreground text-foreground font-normal"
                    autoFocus
                  />
                  <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-0.5 rounded border border-border bg-muted/60 px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                    ESC
                  </kbd>
                  <button
                    type="button"
                    onClick={() => setOpenCommand(false)}
                    className="sm:hidden size-6 flex items-center justify-center rounded-full hover:bg-secondary text-muted-foreground"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Command Results List */}
                <CommandList className="flex-1 overflow-y-auto p-2">
                  <CommandEmpty className="py-8 text-center text-xs sm:text-sm text-muted-foreground">
                    {tHeader('noResultsFound')}
                  </CommandEmpty>

                  {/* Quick Actions Group */}
                  {(canBook || canCheckin || canCreateInvoice || canCreateTask || canStaff || canPricing || canReports || canAudit) && (
                    <CommandGroup heading={tHeader('quickActions')} className="px-1 text-xs font-semibold text-muted-foreground">
                      {canBook && (
                        <CommandItem
                          value="new booking reservation add create ክፍል ማስያዝ አዲስ"
                          onSelect={() => runCommand(() => router.push('/reservations?action=new'))}
                          className="cursor-pointer rounded-xl px-3 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-between hover:bg-secondary transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="size-7 rounded-lg bg-secondary flex items-center justify-center text-foreground shrink-0">
                              <Plus size={15} strokeWidth={2.4} />
                            </div>
                            <span>{tHeader('newBooking')}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono">/reservations</span>
                        </CommandItem>
                      )}
                      {canCheckin && (
                        <CommandItem
                          value="check in check out checkin arrival reception guest እንግዳ መቀበያ አስገባ መግቢያ መውጫ"
                          onSelect={() => runCommand(() => router.push('/checkin'))}
                          className="cursor-pointer rounded-xl px-3 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-between hover:bg-secondary transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="size-7 rounded-lg bg-secondary flex items-center justify-center text-foreground shrink-0">
                              <KeyRound size={15} strokeWidth={2.2} />
                            </div>
                            <span>{tHeader('checkInGuest')}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono">/checkin</span>
                        </CommandItem>
                      )}
                      {canCreateInvoice && (
                        <CommandItem
                          value="create invoice billing payment receipt cash folio ደረሰኝ ክፍያ"
                          onSelect={() => runCommand(() => router.push('/billing'))}
                          className="cursor-pointer rounded-xl px-3 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-between hover:bg-secondary transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="size-7 rounded-lg bg-secondary flex items-center justify-center text-foreground shrink-0">
                              <Banknote size={15} strokeWidth={2.2} />
                            </div>
                            <span>{tHeader('createInvoice')}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono">/billing</span>
                        </CommandItem>
                      )}
                      {canCreateTask && (
                        <CommandItem
                          value="housekeeping cleaning room clean task maintenance ጽዳት ጥገና ስራ"
                          onSelect={() => runCommand(() => router.push('/housekeeping'))}
                          className="cursor-pointer rounded-xl px-3 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-between hover:bg-secondary transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="size-7 rounded-lg bg-secondary flex items-center justify-center text-foreground shrink-0">
                              <Paintbrush size={15} strokeWidth={2.2} />
                            </div>
                            <span>{tHeader('housekeepingTask')}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono">/housekeeping</span>
                        </CommandItem>
                      )}
                      {canStaff && (
                        <CommandItem
                          value="staff employees users team members roles ሰራተኞች አባላት"
                          onSelect={() => runCommand(() => router.push('/staff'))}
                          className="cursor-pointer rounded-xl px-3 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-between hover:bg-secondary transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="size-7 rounded-lg bg-secondary flex items-center justify-center text-foreground shrink-0">
                              <UsersRound size={15} strokeWidth={2.2} />
                            </div>
                            <span>{tHeader('manageStaff')}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono">/staff</span>
                        </CommandItem>
                      )}
                      {canReports && (
                        <CommandItem
                          value="reports analytics revenue insights statistics ሪፖርቶች ገቢ ትንታኔ"
                          onSelect={() => runCommand(() => router.push('/reports'))}
                          className="cursor-pointer rounded-xl px-3 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-between hover:bg-secondary transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="size-7 rounded-lg bg-secondary flex items-center justify-center text-foreground shrink-0">
                              <LineChart size={15} strokeWidth={2.2} />
                            </div>
                            <span>{tHeader('viewReports')}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono">/reports</span>
                        </CommandItem>
                      )}
                      {canAudit && (
                        <CommandItem
                          value="audit log activity history security timeline ኦዲት መዝገብ"
                          onSelect={() => runCommand(() => router.push('/audit'))}
                          className="cursor-pointer rounded-xl px-3 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-between hover:bg-secondary transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="size-7 rounded-lg bg-secondary flex items-center justify-center text-foreground shrink-0">
                              <ScrollText size={15} strokeWidth={2.2} />
                            </div>
                            <span>{tHeader('viewAudit')}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono">/audit</span>
                        </CommandItem>
                      )}
                    </CommandGroup>
                  )}

                  <CommandSeparator className="my-2" />

                  {/* Main Navigation Group */}
                  <CommandGroup heading={tHeader('mainNavigation')} className="px-1 text-xs font-semibold text-muted-foreground">
                    {visibleNavLinks.map((link) => {
                      const linkNavKey = getNavKeyForHref(link.href);
                      return (
                        <CommandItem
                          key={link.href}
                          value={`${link.label} ${tNav(linkNavKey)} ${link.href}`}
                          onSelect={() => runCommand(() => router.push(link.href))}
                          className="cursor-pointer rounded-xl px-3 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-between hover:bg-secondary transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="size-7 rounded-lg bg-secondary flex items-center justify-center text-foreground shrink-0">
                              {getNavIcon(link.href)}
                            </div>
                            <span>{tNav(linkNavKey) || link.label}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono">{link.href}</span>
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>

                  <CommandSeparator className="my-2" />

                  {/* Settings & Preferences Group */}
                  <CommandGroup heading={tHeader('settingsConfiguration')} className="px-1 text-xs font-semibold text-muted-foreground">
                    <CommandItem
                      value="account settings profile user password መለያ የመለያ ቅንብሮች"
                      onSelect={() => runCommand(() => router.push('/settings?tab=account'))}
                      className="cursor-pointer rounded-xl px-3 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-between hover:bg-secondary transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="size-7 rounded-lg bg-secondary flex items-center justify-center text-foreground shrink-0">
                          <User size={15} strokeWidth={2.2} />
                        </div>
                        <span>{tHeader('accountSettings')}</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground font-mono">/settings?tab=account</span>
                    </CommandItem>

                    {canPricing && (
                      <CommandItem
                        value="seasonal pricing rates discounts tariffs የወቅታዊ ዋጋዎች"
                        onSelect={() => runCommand(() => router.push('/seasonal-pricing'))}
                        className="cursor-pointer rounded-xl px-3 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-between hover:bg-secondary transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="size-7 rounded-lg bg-secondary flex items-center justify-center text-foreground shrink-0">
                            <BadgePercent size={15} strokeWidth={2.2} />
                          </div>
                          <span>{tNav('seasonalPricing')}</span>
                        </div>
                        <span className="text-[10px] text-muted-foreground font-mono">/seasonal-pricing</span>
                      </CommandItem>
                    )}

                    {canSettings && (
                      <CommandItem
                        value="system settings general hotel configuration የስርዓት ቅንብሮች"
                        onSelect={() => runCommand(() => router.push('/settings'))}
                        className="cursor-pointer rounded-xl px-3 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-between hover:bg-secondary transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="size-7 rounded-lg bg-secondary flex items-center justify-center text-foreground shrink-0">
                            <Settings size={15} strokeWidth={2.2} />
                          </div>
                          <span>{tHeader('systemSettings')}</span>
                        </div>
                        <span className="text-[10px] text-muted-foreground font-mono">/settings</span>
                      </CommandItem>
                    )}

                    {/* Quick Theme Toggles */}
                    <CommandItem
                      value="theme light mode switch ብሩህ ገጽታ"
                      onSelect={() => runCommand(() => setTheme('light'))}
                      className="cursor-pointer rounded-xl px-3 py-2 text-xs sm:text-sm font-normal text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="size-7 rounded-lg bg-secondary flex items-center justify-center text-foreground shrink-0">
                          <Sun size={15} strokeWidth={2.2} />
                        </div>
                        <span>{tHeader('themeLight')}</span>
                      </div>
                      {theme === 'light' && <Check size={14} className="text-primary" />}
                    </CommandItem>

                    <CommandItem
                      value="theme dark mode switch ጨለማ ገጽታ"
                      onSelect={() => runCommand(() => setTheme('dark'))}
                      className="cursor-pointer rounded-xl px-3 py-2 text-xs sm:text-sm font-normal text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="size-7 rounded-lg bg-secondary flex items-center justify-center text-foreground shrink-0">
                          <Moon size={15} strokeWidth={2.2} />
                        </div>
                        <span>{tHeader('themeDark')}</span>
                      </div>
                      {theme === 'dark' && <Check size={14} className="text-primary" />}
                    </CommandItem>

                    <CommandItem
                      value="theme system mode switch ሲስተም ገጽታ"
                      onSelect={() => runCommand(() => setTheme('system'))}
                      className="cursor-pointer rounded-xl px-3 py-2 text-xs sm:text-sm font-normal text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="size-7 rounded-lg bg-secondary flex items-center justify-center text-foreground shrink-0">
                          <Laptop size={15} strokeWidth={2.2} />
                        </div>
                        <span>{tHeader('themeSystem')}</span>
                      </div>
                      {theme === 'system' && <Check size={14} className="text-primary" />}
                    </CommandItem>
                  </CommandGroup>
                </CommandList>

                {/* Palette Footer */}
                <div className="hidden sm:flex items-center justify-between border-t border-border/80 px-4 py-2 bg-muted/30 text-[11px] text-muted-foreground shrink-0 select-none">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <kbd className="rounded border border-border bg-card px-1 py-0.5 font-mono text-[9px]">↑</kbd>
                      <kbd className="rounded border border-border bg-card px-1 py-0.5 font-mono text-[9px]">↓</kbd>
                      <span>{tHeader('navigationShortcuts')}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <kbd className="rounded border border-border bg-card px-1 py-0.5 font-mono text-[9px]">↵</kbd>
                      <span>{tCommon('apply')}</span>
                    </span>
                  </div>
                  <span className="flex items-center gap-1">
                    <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[9px]">ESC</kbd>
                    <span>{tCommon('close')}</span>
                  </span>
                </div>
              </Command>
            </div>
          </div>
        )}

        {/* Page-Specific Interactive Guide Trigger */}
        <div data-tour="header-guide-trigger">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => startTour(currentTourPageKey, user?.id ? String(user.id) : 'default')}
                aria-label={tGuidance('pageGuideButton')}
                className="size-9 aspect-square shrink-0 flex items-center justify-center rounded-full bg-secondary hover:bg-accent border border-border text-foreground transition-all active:scale-95 cursor-pointer shadow-2xs"
              >
                <HelpCircle size={16} strokeWidth={2.2} className="text-foreground transition-colors" />
              </button>
            </TooltipTrigger>
            <TooltipContent
              side="bottom"
              align="center"
              sideOffset={8}
              className="bg-popover text-popover-foreground border border-border/80 shadow-lg text-xs font-medium px-3 py-1.5 rounded-xl z-50"
            >
              <p>{tGuidance('pageGuideTooltip')}</p>
            </TooltipContent>
          </Tooltip>
        </div>

        {/* 3-Mode Theme Selector (Light / Dark / System) */}
        <div data-tour="header-theme">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Toggle theme (Light, Dark, System)"
                className="size-9 aspect-square shrink-0 flex items-center justify-center rounded-full bg-primary hover:bg-primary-hover border border-primary/40 text-primary-foreground transition-all active:scale-95 cursor-pointer shadow-xs"
              >
                {mounted ? (
                  theme === 'system' ? (
                    <Laptop size={16} strokeWidth={2.2} />
                  ) : resolvedTheme === 'dark' ? (
                    <Moon size={16} strokeWidth={2.2} />
                  ) : (
                    <Sun size={16} strokeWidth={2.2} />
                  )
                ) : (
                  <Sun size={16} strokeWidth={2.2} />
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-36 rounded-2xl p-1.5 z-50">
              <DropdownMenuItem
                onClick={() => {
                  setTheme('light');
                  Cookies.set('theme', 'light', { path: '/', expires: 365, sameSite: 'lax' });
                }}
                className={`flex items-center justify-between px-3 py-2 text-xs rounded-xl cursor-pointer ${
                  theme === 'light' ? 'bg-primary/30 font-medium' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <Sun size={14} className="text-amber-500" />
                  <span>{tCommon('light')}</span>
                </div>
                {theme === 'light' && <Check size={13} className="text-primary-foreground dark:text-primary" />}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setTheme('dark');
                  Cookies.set('theme', 'dark', { path: '/', expires: 365, sameSite: 'lax' });
                }}
                className={`flex items-center justify-between px-3 py-2 text-xs rounded-xl cursor-pointer ${
                  theme === 'dark' ? 'bg-primary/30 font-medium' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <Moon size={14} className="text-blue-400" />
                  <span>{tCommon('dark')}</span>
                </div>
                {theme === 'dark' && <Check size={13} className="text-primary-foreground dark:text-primary" />}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setTheme('system');
                  const isSystemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  Cookies.set('theme', isSystemDark ? 'dark' : 'light', { path: '/', expires: 365, sameSite: 'lax' });
                }}
                className={`flex items-center justify-between px-3 py-2 text-xs rounded-xl cursor-pointer ${
                  theme === 'system' ? 'bg-primary/30 font-medium' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <Laptop size={14} className="text-muted-foreground" />
                  <span>{tCommon('system')}</span>
                </div>
                {theme === 'system' && <Check size={13} className="text-primary-foreground dark:text-primary" />}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Language Selector */}
        <div data-tour="header-language">
          <LanguageSwitcher />
        </div>

        {/* Notifications Bell Dropdown */}
        <div data-tour="header-notifications">
          <NotificationDropdown />
        </div>

        {/* User Profile: Circular Avatar (<md) vs Full Pill (>=md) */}
        <div data-tour="header-user">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="relative flex items-center cursor-pointer overflow-visible transition-colors outline-none focus:outline-none shrink-0">
                {/* Mobile Avatar Badge (<md) */}
                <div className="flex md:hidden size-9 aspect-square shrink-0 items-center justify-center rounded-full bg-secondary hover:bg-accent border border-border text-xs font-semibold text-foreground shadow-2xs active:scale-95 transition-transform">
                  {initials}
                </div>

                {/* Desktop User Pill (>=md) */}
                <div className="hidden md:flex h-10 w-[165px] lg:w-[200px] items-center rounded-full border border-border bg-secondary hover:bg-accent pl-3 pr-3.5 gap-2.5 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.04)]">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-card text-xs font-semibold text-foreground shadow-2xs">
                    {initials}
                  </div>
                  <div className="flex flex-col items-start leading-tight min-w-0 flex-1 text-left">
                    <span className="truncate text-xs font-semibold text-foreground w-full">
                      {user?.firstName ?? 'User'} {user?.lastName ?? ''}
                    </span>
                    <span className="truncate text-[10px] font-normal text-muted-foreground w-full">
                      {formatRole(user?.role || 'FRONT_DESK', tEnums)}
                    </span>
                  </div>
                  <ChevronDown size={14} className="text-muted-foreground shrink-0" />
                </div>
              </button>
            </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 font-sans rounded-2xl p-2 z-50">
            <div className="px-3 py-2 border-b border-border mb-1 md:hidden">
              <p className="text-xs font-semibold text-foreground truncate">{user?.firstName ?? 'User'} {user?.lastName ?? ''}</p>
              <p className="text-[10px] text-muted-foreground truncate">{formatRole(user?.role || 'FRONT_DESK', tEnums)}</p>
            </div>
            <DropdownMenuGroup>
              <Link href="/settings" className="block">
                <DropdownMenuItem className="cursor-pointer gap-3 rounded-xl focus:bg-secondary px-3 py-2 text-xs">
                  <Settings size={16} className="text-muted-foreground" />
                  <span className="font-medium">{tNav('settings')}</span>
                </DropdownMenuItem>
              </Link>
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="my-1" />
            <DropdownMenuItem 
              onSelect={() => setIsLogoutConfirmOpen(true)}
              className="cursor-pointer gap-3 rounded-xl text-red-500 focus:bg-red-500/10 focus:text-red-600 dark:focus:text-red-400 px-3 py-2 text-xs"
            >
              <LogOut size={16} className="text-red-500" />
              <span className="font-medium">{tNav('logout')}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
      </div>

      {/* Logout Confirmation Dialog */}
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
    </header>
  );
}
