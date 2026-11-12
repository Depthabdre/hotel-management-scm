// frontend/src/app/[locale]/layout.tsx
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { cookies } from 'next/headers';
import { Poppins, Noto_Sans_Ethiopic } from 'next/font/google';
import { ReactQueryProvider } from '@/providers/ReactQueryProvider';
import { SocketProvider } from '@/providers/SocketProvider';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { Metadata } from 'next';
import '@/app/globals.css';

export const metadata: Metadata = {
  title: 'Horan HMS - Hotel Management System',
  description: 'Enterprise Cloud Hotel & Property Management System',
};

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-poppins',
  display: 'swap',
});

const notoSansEthiopic = Noto_Sans_Ethiopic({
  subsets: ['ethiopic'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-noto-ethiopic',
  display: 'swap',
});

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }> | { locale: string };
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const resolvedParams = await params;
  const { locale } = resolvedParams;
  const messages = await getMessages();

  const cookieStore = await cookies();
  const themeCookie = cookieStore.get('theme')?.value;
  const isDark = themeCookie === 'dark';

  return (
    <html
      lang={locale}
      className={`${isDark ? 'dark ' : ''}${poppins.variable} ${notoSansEthiopic.variable} ${locale === 'am' ? 'font-ethiopic' : 'font-sans'}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
          enableColorScheme={false}
        >
          <ReactQueryProvider>
            <SocketProvider>
              <NextIntlClientProvider messages={messages}>
                <TooltipProvider delayDuration={300}>
                  <ProgressBar />
                  {children}
                  <ToastContainer />
                </TooltipProvider>
              </NextIntlClientProvider>
            </SocketProvider>
          </ReactQueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}