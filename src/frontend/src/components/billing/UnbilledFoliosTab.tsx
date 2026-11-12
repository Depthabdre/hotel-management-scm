'use client';

import React, { useState } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useBillingStore } from '@/store/billing.store';
import { useToastStore } from '@/store/toast.store';
import { useTranslations } from 'next-intl';
import { useReservationsQuery } from '@/hooks/reservations/useReservations';
import { UnbilledFoliosTable } from './UnbilledFoliosTable';
import { SearchInput } from '@/components/ui/SearchInput';
import { RefreshCcw } from 'lucide-react';
import { Reservation } from '@/types/reservations';
import { GenerateInvoiceModal } from './GenerateInvoiceModal';

export function UnbilledFoliosTab() {
  const tBilling = useTranslations('Billing');
  const tToasts = useTranslations('Toasts');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const addToast = useToastStore((s) => s.addToast);
  const { searchQuery, setSearchQuery } = useBillingStore();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);

  const urlSearch = searchParams.get('search') || searchQuery || '';

  const filters = {
    page,
    limit,
    status: 'CHECKED_IN' as const,
    hasUnbilledItems: true,
  };

  const { data, isLoading, isError, refetch, isFetching } = useReservationsQuery(filters);

  // Fallback for search: The backend `useReservationsQuery` filters object might not have `guestName` search implemented yet.
  // We'll pass it to backend if it does, but for now we also filter client-side just in case.
  const rawReservations = data?.data || [];
  const reservations = rawReservations.filter((res: Reservation) => {
    if (!urlSearch) return true;
    const q = urlSearch.toLowerCase();
    const guestName = (res.guest?.fullName || '').toLowerCase();
    return res.id.toString().includes(q) || guestName.includes(q);
  });
  
  const total = data?.meta?.total || 0;

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-transparent lg:bg-card p-0 lg:p-6 rounded-none lg:rounded-[24px] border-0 lg:border lg:border-border/50 shadow-none lg:shadow-xs font-poppins">
      {/* Tab Header */}
      <div className="shrink-0 flex items-center justify-between mb-6">
        <h2 className="text-base lg:text-lg font-semibold tracking-tight text-foreground font-poppins">
          {tBilling('unbilledFolios')}
        </h2>
        <button 
          type="button" 
          onClick={() => {
            setSearchQuery('');
            setPage(1);
            router.replace(pathname + '?tab=unbilled', { scroll: false });
            refetch();
            addToast(tToasts('unbilledFoliosRefreshed'), 'success');
          }} 
          disabled={isFetching}
          className="w-7 h-7 rounded-full border border-muted-foreground/40 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/60 transition-colors cursor-pointer bg-transparent outline-none focus:outline-none disabled:opacity-50"
          aria-label={tBilling('unbilledFolios')}
        >
          <RefreshCcw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Filters */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 mb-6 w-full">
        {/* Search Input */}
        <SearchInput
          placeholder={tBilling('searchPlaceholderFolios')}
          containerClassName="w-full lg:flex-1 lg:max-w-xl"
          className="h-10 rounded-full text-sm font-poppins"
        />
      </div>

      {/* Table */}
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center text-muted-foreground font-poppins">{tBilling('loadingFolios')}</div>
        ) : isError ? (
          <div className="py-20 text-center text-destructive font-poppins">{tBilling('failedToLoadFolios')}</div>
        ) : (
          <UnbilledFoliosTable
            reservations={reservations}
            page={page}
            limit={limit}
            total={total}
            onPageChange={setPage}
            onLimitChange={setLimit}
            onGenerateInvoice={(reservation) => setSelectedReservation(reservation)}
          />
        )}
      </div>

      {/* Generate Invoice Modal */}
      {selectedReservation && (
        <GenerateInvoiceModal
          reservation={selectedReservation}
          onClose={() => setSelectedReservation(null)}
        />
      )}
    </div>
  );
}
