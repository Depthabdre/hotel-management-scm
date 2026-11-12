// frontend/src/components/layout/LanguageSwitcher.tsx
'use client';

import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/routing';
import { useTheme } from 'next-themes';
import Cookies from 'js-cookie';
import { ChevronDown, Check } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export const SUPPORTED_LOCALES = [
  { code: 'en', flag: '🇺🇸', label: 'English', short: 'EN' },
  { code: 'am', flag: '🇪🇹', label: 'አማርኛ', short: 'አማ' },
] as const;

interface LanguageSwitcherProps {
  className?: string;
  variant?: 'compact' | 'full';
}

export function LanguageSwitcher({ className = '', variant = 'compact' }: LanguageSwitcherProps) {
  const currentLocale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const { theme, resolvedTheme } = useTheme();

  const active = SUPPORTED_LOCALES.find((l) => l.code === currentLocale) || SUPPORTED_LOCALES[0];

  const handleSelect = (localeCode: string) => {
    if (localeCode === currentLocale) return;
    const activeTheme = theme === 'system' ? (resolvedTheme || 'light') : (theme || 'light');
    if (activeTheme) {
      Cookies.set('theme', activeTheme, { path: '/', expires: 365, sameSite: 'lax' });
    }
    router.replace(pathname, { locale: localeCode });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Select Language"
          className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-foreground border border-border bg-secondary hover:bg-accent transition-colors cursor-pointer outline-none focus:outline-none shrink-0 ${className}`}
        >
          <span className="text-sm leading-none">{active.flag}</span>
          <span className="text-xs font-semibold text-foreground">
            {variant === 'full' ? active.label : active.short}
          </span>
          <ChevronDown size={12} className="text-foreground/70" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-36 rounded-2xl p-1.5 z-50 bg-popover border border-border shadow-xl">
        {SUPPORTED_LOCALES.map((item) => {
          const isSelected = item.code === currentLocale;
          return (
            <DropdownMenuItem
              key={item.code}
              onClick={() => handleSelect(item.code)}
              className={`flex items-center justify-between px-3 py-2 text-xs rounded-xl cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-primary/20 font-semibold text-foreground'
                  : 'font-normal text-foreground hover:bg-secondary'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-sm leading-none">{item.flag}</span>
                <span>{item.label}</span>
              </div>
              {isSelected && <Check size={13} className="text-primary font-bold" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
