import { Navbar } from '@/components/landing/Navbar';
import { Hero } from '@/components/landing/Hero';
import { TrustedBy } from '@/components/landing/TrustedBy';
import { Features } from '@/components/landing/Features';
import { Pricing } from '@/components/landing/Pricing';
import { Testimonials } from '@/components/landing/Testimonials';
import { ContactCTA } from '@/components/landing/ContactCTA';
import { Footer } from '@/components/landing/Footer';

interface RootPageProps {
  params: Promise<{ locale: string }> | { locale: string };
}

export default async function RootPage({ params }: RootPageProps) {
  const resolvedParams = await params;
  const { locale = 'en' } = resolvedParams;

  return (
    <div className="min-h-screen bg-background font-sans text-foreground antialiased selection:bg-primary selection:text-foreground">
      <Navbar locale={locale} />
      <main>
        <Hero locale={locale} />
        <TrustedBy />
        <Features />
        <Pricing />
        <Testimonials />
        <ContactCTA />
      </main>
      <Footer />
    </div>
  );
}