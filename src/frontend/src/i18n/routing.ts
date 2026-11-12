import { defineRouting } from 'next-intl/routing';
import { createNavigation } from 'next-intl/navigation';

export const routing = defineRouting({
  locales: ['en', 'am'],
  defaultLocale: 'en',
  localePrefix: 'always', // Ensures prefixing (e.g. /en/home, /am/home)
});

export const { Link, redirect, usePathname, useRouter } =
  createNavigation(routing);