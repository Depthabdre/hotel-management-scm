'use client';

import React from 'react';
import { useBillingStore } from '@/store/billing.store';
import { IssuedInvoicesTab } from '@/components/billing/IssuedInvoicesTab';
import { UnbilledFoliosTab } from '@/components/billing/UnbilledFoliosTab';
import { usePageTour } from '@/components/guidance/useGuidanceStore';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';

function BillingPageContent() {
  const tBilling = useTranslations('Billing');

  // Automatically triggers first-encounter step-by-step guidance for Billing
  usePageTour('BILLING');

  const { activeTab, setActiveTab } = useBillingStore();

  return (
    <div className="flex flex-col min-h-0 h-full max-w-[1400px] overflow-hidden font-poppins">
      {/* Pill Tab Navigation */}
      <div data-tour="billing-tabs" className="shrink-0 flex items-center gap-2 p-1.5 bg-card border border-border/50 rounded-full w-fit mb-4">
        <button
          onClick={() => setActiveTab('issued')}
          className={cn(
            "px-6 py-2 rounded-full text-sm font-medium transition-colors cursor-pointer font-poppins",
            activeTab === 'issued' 
              ? "text-foreground bg-secondary border border-border font-semibold shadow-xs" 
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {tBilling('issuedInvoices')}
        </button>
        <button
          onClick={() => setActiveTab('unbilled')}
          className={cn(
            "px-6 py-2 rounded-full text-sm font-medium transition-colors cursor-pointer font-poppins",
            activeTab === 'unbilled' 
              ? "text-foreground bg-secondary border border-border font-semibold shadow-xs" 
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {tBilling('unbilledFolios')}
        </button>
      </div>

      {/* Active Tab Content */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden pb-2">
        {activeTab === 'issued' ? <IssuedInvoicesTab /> : <UnbilledFoliosTab />}
      </div>
    </div>
  );
}

export default function BillingPage() {
  const tBilling = useTranslations('Billing');
  return (
    <React.Suspense fallback={<div className="p-8 text-muted-foreground animate-pulse font-semibold">{tBilling('loading')}</div>}>
      <BillingPageContent />
    </React.Suspense>
  );
}