// frontend/src/middleware.ts
import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from './i18n/routing';
import { APP_CONSTANTS } from '@/lib/config/constants';
import { DASHBOARD_LINKS, getDefaultRouteForRole } from '@/lib/config/navigation';
import { Role } from '@/types/user';
import { jwtVerify, errors } from 'jose';

const intlMiddleware = createMiddleware(routing);

const protectedRoutes = [
  '/dashboard',
  '/rooms',
  '/reservations',
  '/checkin',
  '/billing',
  '/housekeeping',
  '/reports',
  '/audit',
  '/staff',
  '/settings'
];
const publicAuthRoutes = ['/login', '/forgot-password', '/reset-password', '/set-password'];

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const pathWithoutLocale = pathname.replace(new RegExp(`^/(${routing.locales.join('|')})`), '') || '/';
  const localeMatch = pathname.match(new RegExp(`^/(${routing.locales.join('|')})`));
  const locale = localeMatch ? localeMatch[1] : routing.defaultLocale;

  const token = request.cookies.get(APP_CONSTANTS.AUTH_COOKIE_KEY)?.value;

  let verifiedRole: Role | null = null;
  let isAuthenticated = false;

  if (token) {
    try {
      const secretKey = new TextEncoder().encode(JWT_SECRET);
      const { payload } = await jwtVerify(token, secretKey);
      verifiedRole = (payload.role || (payload.user as { role?: string })?.role) as Role;
      isAuthenticated = true;
    } catch (err) {
      // If the token is validly signed but has expired, extract the verified claims to permit client-side Axios token refresh
      if (err instanceof errors.JWTExpired || (err as { code?: string })?.code === 'ERR_JWT_EXPIRED') {
        const payload = (err as errors.JWTExpired).payload;
        const extractedRole = (payload?.role || (payload?.user as { role?: string })?.role) as Role;

        if (extractedRole) {
          verifiedRole = extractedRole;
          isAuthenticated = true;
        } else {
          isAuthenticated = false;
          verifiedRole = null;
        }
      } else {
        // Invalid signature, forged token, or malformed JWT: strictly reject
        isAuthenticated = false;
        verifiedRole = null;
      }
    }
  }

  // PROTECTED ROUTE LOGIC & VERIFIED RBAC
  const isProtectedRoute = protectedRoutes.some(route => pathWithoutLocale.startsWith(route));

  if (isProtectedRoute) {
    if (!isAuthenticated || !verifiedRole) {
      const response = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
      response.cookies.delete(APP_CONSTANTS.AUTH_COOKIE_KEY);
      return response;
    }

    const activeLink = DASHBOARD_LINKS.find(link => pathWithoutLocale.startsWith(link.href));

    if (activeLink) {
      const hasAccess = activeLink.allowedRoles.includes(verifiedRole);

      if (!hasAccess) {
        const fallback = getDefaultRouteForRole(verifiedRole);
        return NextResponse.redirect(new URL(`/${locale}${fallback}`, request.url));
      }
    }
  }

  // PUBLIC AUTH ROUTE LOGIC
  const isPublicAuthRoute = publicAuthRoutes.some(route => pathWithoutLocale.startsWith(route));
  if (isPublicAuthRoute && isAuthenticated && verifiedRole) {
    const destination = getDefaultRouteForRole(verifiedRole);
    return NextResponse.redirect(new URL(`/${locale}${destination}`, request.url));
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: [
    '/',
    '/(am|en)/:path*',
    '/((?!api|_next|_vercel|.*\\..*).*)',
  ],
};