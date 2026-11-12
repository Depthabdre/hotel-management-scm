'use client';

import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { DASHBOARD_LINKS } from '@/lib/config/navigation';
import { Role } from '@/types/user';

interface SidebarSkeletonProps {
  collapsed?: boolean;
  role?: Role;
  itemCount?: number;
  className?: string;
}

const DEFAULT_NAV_WIDTHS = [
  'max-w-[110px]',
  'max-w-[90px]',
  'max-w-[130px]',
  'max-w-[100px]',
  'max-w-[120px]',
  'max-w-[85px]',
  'max-w-[105px]',
  'max-w-[95px]',
];

export function SidebarSkeleton({
  collapsed = false,
  role,
  itemCount,
  className,
}: SidebarSkeletonProps) {
  // Determine list of links based on user role if available
  let count = itemCount ?? 5;
  let hasSettings = true;

  if (role) {
    const allowed = DASHBOARD_LINKS.filter((l) => l.allowedRoles.includes(role));
    const mainAllowed = allowed.filter((l) => l.href !== '/settings');
    count = mainAllowed.length;
    hasSettings = allowed.some((l) => l.href === '/settings');
  }

  const navItems = Array.from({ length: count });

  return (
    <aside
      className={cn(
        'hidden lg:flex h-full bg-bg-card text-txt-primary flex-col border-r border-accent/20 transition-all duration-200',
        collapsed ? 'w-[72px]' : 'w-60',
        className
      )}
      aria-label="Loading sidebar navigation"
    >
      {/* Brand Header Skeleton */}
      <div
        className={cn(
          'flex items-center justify-center pb-2',
          collapsed ? 'pt-4 px-2' : 'pt-6 pr-4'
        )}
      >
        {collapsed ? (
          <Skeleton className="w-10 h-10 rounded-full shrink-0" />
        ) : (
          <div className="w-2/5 flex items-center justify-center py-1">
            <Skeleton className="h-9 w-28 rounded-xl" />
          </div>
        )}
      </div>

      {/* Navigation Links Skeleton */}
      <nav className={cn('flex-1 overflow-y-auto py-2 flex flex-col gap-2 scrollbar-hide', collapsed ? 'px-3' : 'px-4')}>
        {navItems.map((_, index) => {
          const widthClass = DEFAULT_NAV_WIDTHS[index % DEFAULT_NAV_WIDTHS.length];

          return (
            <div
              key={index}
              className={cn(
                'flex items-center bg-stone-100/90 dark:bg-neutral-800/50',
                collapsed ? 'justify-center size-10.5 mx-auto p-0 rounded-full' : 'gap-3 px-3.5 py-2.5 h-10 w-full rounded-[24px]'
              )}
            >
              <Skeleton className="w-4 h-4 rounded-full shrink-0" />
              {!collapsed && <Skeleton className={cn('h-3.5 w-full rounded-md', widthClass)} />}
            </div>
          );
        })}

        {/* Divider before Settings (only rendered if role has settings access) */}
        {hasSettings && (
          <>
            <div className="px-2 my-2">
              <Skeleton className="h-[1.5px] w-full" />
            </div>

            <div
              className={cn(
                'flex items-center bg-stone-100/90 dark:bg-neutral-800/50',
                collapsed ? 'justify-center size-10.5 mx-auto p-0 rounded-full' : 'gap-3 px-3.5 py-2.5 h-10 w-full rounded-[24px]'
              )}
            >
              <Skeleton className="w-4 h-4 rounded-full shrink-0" />
              {!collapsed && <Skeleton className="h-3.5 w-24 rounded-md" />}
            </div>
          </>
        )}
      </nav>

      {/* Footer Skeleton */}
      {!collapsed && (
        <div className="p-6 mt-auto border-t border-accent/10">
          <Skeleton className="h-3 w-36 rounded-md" />
        </div>
      )}
    </aside>
  );
}
