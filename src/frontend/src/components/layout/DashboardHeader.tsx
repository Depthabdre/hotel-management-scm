'use client';

import { useAuthStore } from '@/store/auth.store';
import { ReactNode } from 'react';

interface DashboardHeaderProps {
  title?: string;
  mobileLeftSlot?: ReactNode;
}

export default function DashboardHeader({ title, mobileLeftSlot }: DashboardHeaderProps) {
  const user = useAuthStore((state) => state.user);
  const userRoleDisplay = user?.role ? user.role.replace('_', ' ') : 'Manager';
  const displayTitle = title ?? userRoleDisplay;

  return (
    <>
      <header className="lg:hidden fixed top-0 left-0 right-0 z-30 h-[64px] bg-bg-primary border-b border-gray-300 flex items-center px-8">
        <div className="flex items-center gap-[18px]">
          {mobileLeftSlot}
        </div>
      </header>

      <header className="hidden lg:flex items-center shrink-0 animate-in fade-in slide-in-from-top-4 duration-300">
        <h1
          style={{
            fontFamily: 'Poppins',
            fontWeight: 500,
            fontSize: '18px',
            lineHeight: '28px',
            letterSpacing: '0%',
            verticalAlign: 'middle',
          }}
          className="text-foreground capitalize"
        >
          {displayTitle}
        </h1>
      </header>
    </>
  );
}
