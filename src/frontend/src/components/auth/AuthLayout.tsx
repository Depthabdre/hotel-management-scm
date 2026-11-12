// frontend/src/components/auth/AuthLayout.tsx
'use client';

import Image from 'next/image';
import { ReactNode } from 'react';

interface AuthLayoutProps {
  children: ReactNode;
  contentWidth?: number;
}

export default function AuthLayout({ children, contentWidth = 482 }: AuthLayoutProps) {
  return (
    <div className="min-h-screen w-full font-sans bg-background text-foreground flex flex-col lg:flex-row overflow-x-hidden relative">
      {/* Unified Top-Left Logo (Positioned top-left on both Mobile and Desktop) */}
      <div className="absolute top-6 left-6 sm:top-8 sm:left-8 z-30 size-14 sm:size-16">
        <Image
          src="/images/Theme/newLogo.png"
          alt="Hotel Logo"
          fill
          className="object-contain"
          priority
        />
      </div>

      {/* Left Column: Visual Illustration Panel (60% Desktop Width via lg:w-3/5) */}
      <div className="hidden lg:flex lg:w-3/5 relative min-h-screen shrink-0 overflow-hidden bg-slate-900">
        <Image
          src="/HD/image.png"
          alt="Hillside Hotel"
          fill
          className="object-cover object-center dark:hidden"
          priority
        />
        <Image
          src="/HD/AuthImageDarkMode.jpg"
          alt="Hillside Hotel"
          fill
          className="object-cover object-center hidden dark:block"
          priority
        />
      </div>

      {/* Right Column: Form Container (40% Desktop Width via lg:w-2/5) */}
      <div className="flex-1 lg:w-2/5 flex flex-col justify-center items-center pt-20 pb-8 px-6 sm:pt-24 sm:pb-12 sm:px-12 lg:py-14 lg:px-14 min-h-screen relative">
        {/* Form Box */}
        <div className="w-full mx-auto" style={{ maxWidth: contentWidth }}>
          {children}
        </div>
      </div>
    </div>
  );
}
