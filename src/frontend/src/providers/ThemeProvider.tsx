'use client';

import * as React from 'react';
import { ThemeProvider as NextThemesProvider, useTheme } from 'next-themes';
import type { ThemeProviderProps } from 'next-themes';
import Cookies from 'js-cookie';

// Suppress React 19 / Next.js 16 false-positive warning regarding next-themes inline script injection
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  const originalError = console.error;
  console.error = (...args: unknown[]) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('Encountered a script tag while rendering React component')
    ) {
      return;
    }
    originalError.apply(console, args);
  };
}

function ThemeCookieSync() {
  const { theme, resolvedTheme } = useTheme();

  React.useEffect(() => {
    const activeTheme = theme === 'system' ? (resolvedTheme || 'light') : (theme || 'light');
    if (activeTheme) {
      Cookies.set('theme', activeTheme, { path: '/', expires: 365, sameSite: 'lax' });
    }
  }, [theme, resolvedTheme]);

  return null;
}

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider
      enableColorScheme={false}
      disableTransitionOnChange
      {...props}
    >
      <ThemeCookieSync />
      {children}
    </NextThemesProvider>
  );
}
