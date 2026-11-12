'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, Sun, Moon, Laptop } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useTranslations } from 'next-intl';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';

interface NavbarProps {
  locale?: string;
}

export function Navbar({ locale = 'en' }: NavbarProps) {
  const t = useTranslations('Landing');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeLink, setActiveLink] = useState('platform');
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const navLinks = useMemo(
    () => [
      { key: 'platform', label: t('platform'), href: '#platform' },
      { key: 'features', label: t('features'), href: '#features' },
      { key: 'pricing', label: t('pricing'), href: '#pricing' },
      { key: 'reviews', label: t('reviews'), href: '#reviews' },
      { key: 'contact', label: t('contact'), href: '#contact' },
    ],
    [t]
  );

  useEffect(() => {
    const handleScroll = () => {
      const sections = navLinks.map((link) => link.href.replace('#', ''));
      const scrollPosition = window.scrollY + 100;

      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const top = element.offsetTop;
          const height = element.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            const foundLink = navLinks.find((l) => l.href === `#${section}`);
            if (foundLink) {
              setActiveLink(foundLink.key);
            }
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [navLinks]);

  return (
    <header className="sticky top-0 z-50 w-full bg-card/90 backdrop-blur-md transition-all border-b border-border/40">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">

        {/* Brand Logo */}
        <Link href={`/${locale}`} className="flex items-center group sm:-ml-2 xl:-ml-24 pr-2">
          <div className="relative size-12 sm:size-14 flex items-center justify-start transition-transform group-hover:scale-105">
            <Image
              src="/images/Theme/newLogo.png"
              alt="Horan Hotel Logo"
              width={56}
              height={56}
              priority
              className="h-full w-full object-contain"
            />
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8">
          {navLinks.map((link) => {
            const isActive = activeLink === link.key;
            return (
              <Link
                key={link.key}
                href={`/${locale}${link.href}`}
                onClick={() => setActiveLink(link.key)}
                className={`text-sm font-medium transition-all relative py-1.5 ${isActive
                  ? 'text-foreground font-semibold border-b-2 border-primary pb-1'
                  : 'text-muted-foreground hover:text-foreground border-b-2 border-transparent hover:border-primary/60 pb-1'
                  }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-3">
          {/* Language Switcher */}
          <LanguageSwitcher />

          {/* Theme Switcher */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Toggle theme"
                className="flex size-9 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-secondary transition-colors cursor-pointer"
              >
                {mounted && theme === 'dark' ? (
                  <Moon className="size-4 text-foreground" />
                ) : mounted && theme === 'light' ? (
                  <Sun className="size-4 text-foreground" />
                ) : (
                  <Laptop className="size-4 text-foreground" />
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-popover border-border text-popover-foreground">
              <DropdownMenuItem onClick={() => setTheme('light')} className="cursor-pointer hover:bg-secondary">
                <Sun className="mr-2 size-4" />
                <span>Light</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('dark')} className="cursor-pointer hover:bg-secondary">
                <Moon className="mr-2 size-4" />
                <span>Dark</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('system')} className="cursor-pointer hover:bg-secondary">
                <Laptop className="mr-2 size-4" />
                <span>System</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Link
            href={`/${locale}/dashboard`}
            className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary-hover shadow-xs active:scale-95 cursor-pointer font-sans"
          >
            <span>{t('login')}</span>
          </Link>
        </div>

        {/* Mobile Menu & Theme Switcher */}
        <div className="md:hidden flex items-center gap-2">
          {/* Language Switcher Mobile */}
          <LanguageSwitcher />

          {/* Theme Switcher Mobile */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Toggle theme"
                className="flex size-9 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-secondary transition-colors cursor-pointer"
              >
                {mounted && theme === 'dark' ? (
                  <Moon className="size-4 text-foreground" />
                ) : mounted && theme === 'light' ? (
                  <Sun className="size-4 text-foreground" />
                ) : (
                  <Laptop className="size-4 text-foreground" />
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-popover border-border text-popover-foreground">
              <DropdownMenuItem onClick={() => setTheme('light')} className="cursor-pointer">
                <Sun className="mr-2 size-4" />
                <span>Light</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('dark')} className="cursor-pointer">
                <Moon className="mr-2 size-4" />
                <span>Dark</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('system')} className="cursor-pointer">
                <Laptop className="mr-2 size-4" />
                <span>System</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-foreground hover:bg-secondary transition-colors"
                aria-label="Toggle navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>

            <SheetContent side="right" className="w-full sm:max-w-sm bg-card p-6 border-l border-border flex flex-col justify-between">
              <div>
                <SheetHeader className="text-left pb-4 border-b border-border mb-4">
                  <SheetTitle className="flex items-center gap-2">
                    <div className="relative size-10 flex items-center justify-start">
                      <Image
                        src="/images/Theme/newLogo.png"
                        alt="Horan Hotel Logo"
                        width={40}
                        height={40}
                        className="h-full w-full object-contain"
                      />
                    </div>
                  </SheetTitle>
                </SheetHeader>

                <div className="flex flex-col space-y-2 mt-4">
                  {navLinks.map((link) => {
                    const isActive = activeLink === link.key;
                    return (
                      <Link
                        key={link.key}
                        href={`/${locale}${link.href}`}
                        onClick={() => {
                          setActiveLink(link.key);
                          setMobileMenuOpen(false);
                        }}
                        className={`rounded-xl px-4 py-3 text-base font-medium transition-all ${isActive
                          ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                          : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                          }`}
                      >
                        {link.label}
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-border mt-auto">
                <Link
                  href={`/${locale}/dashboard`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex w-full items-center justify-center rounded-full bg-primary px-5 py-3 text-center text-base font-semibold text-primary-foreground hover:bg-primary-hover transition-all shadow-xs font-sans"
                >
                  <span>{t('login')}</span>
                </Link>
              </div>
            </SheetContent>
          </Sheet>
        </div>

      </div>
    </header>
  );
}
