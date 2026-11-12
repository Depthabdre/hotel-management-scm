// frontend/src/lib/config/navigation.ts
import { Role } from '@/types/user';

export interface NavItem {
  label: string;
  href: string;
  allowedRoles: Role[];
}

export const DASHBOARD_LINKS: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    allowedRoles: ['OWNER', 'MANAGER', 'FRONT_DESK', 'HOUSE_KEEPING', 'ACCOUNTANT', 'ADMIN'],
  },
  {
    label: 'Room',
    href: '/rooms',
    allowedRoles: ['OWNER', 'MANAGER', 'ADMIN'],
  },
  {
    label: 'Reservation',
    href: '/reservations',
    allowedRoles: ['OWNER', 'MANAGER', 'FRONT_DESK', 'ADMIN'],
  },
  {
    label: 'Check in/ check out',
    href: '/checkin',
    allowedRoles: ['OWNER', 'MANAGER', 'FRONT_DESK', 'ADMIN'],
  },
  {
    label: 'Housekeeping',
    href: '/housekeeping',
    allowedRoles: ['OWNER', 'MANAGER', 'HOUSE_KEEPING', 'ADMIN'],
  },
  {
    label: 'Billing',
    href: '/billing',
    allowedRoles: ['OWNER', 'ACCOUNTANT', 'ADMIN'],
  },
  {
    label: 'Reports',
    href: '/reports',
    allowedRoles: ['OWNER', 'MANAGER', 'ACCOUNTANT', 'ADMIN'],
  },
  {
    label: 'Audit Log',
    href: '/audit',
    allowedRoles: ['OWNER', 'MANAGER', 'ADMIN'],
  },
  {
    label: 'Staff',
    href: '/staff',
    allowedRoles: ['OWNER', 'MANAGER', 'ADMIN'],
  },
  {
    label: 'Seasonal Pricing',
    href: '/seasonal-pricing',
    allowedRoles: ['OWNER', 'MANAGER', 'ADMIN'],
  },
  {
    label: 'Settings',
    href: '/settings',
    allowedRoles: ['OWNER', 'MANAGER', 'FRONT_DESK', 'HOUSE_KEEPING', 'ACCOUNTANT', 'ADMIN'],
  },
];

export const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/rooms/types': 'Room Type List',
  '/rooms': 'Room',
  '/seasonal-pricing': 'Seasonal Pricing',
  '/reservations': 'Reservation',
  '/checkin': 'Check In / Check Out',
  '/housekeeping': 'Housekeeping',
  '/billing': 'Billing & Invoices',
  '/reports': 'Reports',
  '/audit': 'Audit Log',
  '/staff': 'Staff',
  '/settings': 'Settings',
  '/notifications': 'Notifications',
};

export const PAGE_SUBTITLES: Record<string, string> = {
  '/dashboard': 'Monitor real-time hotel performance',
  '/rooms/types': 'Manage room types, capacities, base pricing, and amenities',
  '/rooms': 'Manage room status and availability',
  '/seasonal-pricing': 'Manage dynamic rates, seasonal discounts, and special pricing rules',
  '/reservations': 'Track and schedule guest bookings',
  '/checkin': 'Process guest arrivals and departures',
  '/housekeeping': 'Organize room cleaning and maintenance',
  '/billing': 'Track invoices, payments, and folios',
  '/reports': 'Analyze revenue and operational insights',
  '/audit': 'Review system activity logs',
  '/staff': 'Manage hotel employees and roles',
  '/settings': 'Manage your personal account preferences and security',
  '/notifications': 'Stay updated with hotel operations, guest stays, and alerts',
};

export function getPageInfo(pathname: string): { title: string; subtitle?: string } {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length > 0 && ['en', 'am'].includes(segments[0].toLowerCase())) {
    segments.shift();
  }
  const currentPath = '/' + segments.join('/');

  const title = Object.entries(PAGE_TITLES).find(([key]) =>
    currentPath === key || currentPath.startsWith(key + '/')
  )?.[1] ?? 'Dashboard';

  const subtitle = Object.entries(PAGE_SUBTITLES).find(([key]) =>
    currentPath === key || currentPath.startsWith(key + '/')
  )?.[1];

  return { title, subtitle };
}

/**
 * Directs all roles straight to the landing dashboard. 
 * The dashboard view itself resolves role-specific views.
 */
export const getDefaultRouteForRole = (_role: Role): string => {
  void _role;
  return '/dashboard';
};
