// frontend/src/app/global-not-found.tsx
'use client';

import React from 'react';
import { Poppins } from 'next/font/google';
import '@/app/globals.css';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '800'],
  variable: '--font-poppins',
  display: 'swap',
});

export default function GlobalNotFound() {
  const handleDashboard = () => {
    window.location.href = '/dashboard';
  };

  return (
    <html lang="en" className={`${poppins.variable} font-poppins`}>
      <body className="m-0 p-0 font-poppins bg-background text-foreground antialiased">
        <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background p-4 sm:p-6 text-center select-none overflow-hidden font-poppins">
          <div className="w-full max-w-md flex flex-col items-center justify-center animate-in fade-in duration-300">
            
            {/* Responsive 404 with Radial Gradient & Drop Shadow */}
            <h1
              className="text-8xl sm:text-9xl md:text-[200px] lg:text-[240px] font-bold leading-none tracking-tight drop-shadow-[6px_5px_11px_rgba(0,0,0,0.10)] font-poppins select-none"
              style={{
                background: 'radial-gradient(circle at 50% 40%, #d9f99d 0%, #b5ca8c 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              404
            </h1>

            {/* Title & Description */}
            <div className="mt-4 sm:mt-6 space-y-3 flex flex-col items-center">
              <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground tracking-tight font-poppins">
                Page Not Found
              </h2>

              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-[320px] sm:max-w-sm px-2 font-poppins">
                The section of the hotel doesn’t seem to exist with the current url you are visiting. perhaps it’s under renovation
              </p>
            </div>

            {/* Action Button */}
            <div className="mt-6 sm:mt-8">
              <button
                onClick={handleDashboard}
                className="inline-flex items-center justify-center px-6 py-2.5 sm:px-7 sm:py-3 bg-primary hover:bg-primary-hover active:scale-95 text-primary-foreground font-semibold text-xs sm:text-sm rounded-full transition-all duration-200 shadow-xs cursor-pointer font-poppins"
              >
                Back to dashboard
              </button>
            </div>

          </div>
        </div>
      </body>
    </html>
  );
}