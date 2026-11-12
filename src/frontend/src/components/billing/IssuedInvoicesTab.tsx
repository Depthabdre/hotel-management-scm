import React from 'react';
import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import { SearchInput } from '@/components/ui/SearchInput';
import { useBillingStore } from '@/store/billing.store';
import { useToastStore } from '@/store/toast.store';
import { useTranslations } from 'next-intl';
import { useInvoicesQuery } from '@/hooks/invoices/useInvoices';
import { InvoiceStatus } from '@/types/invoices';
import { IssuedInvoicesTable } from './IssuedInvoicesTable';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RefreshCcw } from 'lucide-react';
import { INVOICE_STATUSES } from '@/lib/validations/invoice';
import { formatInvoiceStatus } from '@/lib/i18n/formatters';

export function IssuedInvoicesTab() {
  const tBilling = useTranslations('Billing');
  const tEnums = useTranslations('Enums');
  const tToasts = useTranslations('Toasts');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const addToast = useToastStore((s) => s.addToast);
  const { statusFilter, setStatusFilter } = useBillingStore();

  const urlSearch = searchParams.get('search') || '';
  const urlPage = Number(searchParams.get('page')) || 1;
  const [limit, setLimit] = React.useState(10);

  const filters = {
    page: urlPage,
    limit,
    status: statusFilter === 'ALL' ? undefined : (statusFilter as InvoiceStatus),
    search: urlSearch || undefined,
  };

  const { data, isLoading, isError, refetch, isFetching } = useInvoicesQuery(filters);

  const invoices = data?.data || [];
  const total = data?.meta?.total || 0;

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-transparent lg:bg-card p-0 lg:p-6 rounded-none lg:rounded-[24px] border-0 lg:border lg:border-border/50 shadow-none lg:shadow-xs font-poppins">
      {/* Tab Header */}
      <div className="shrink-0 flex items-center justify-between mb-6">
        <h2 className="text-base lg:text-lg font-semibold tracking-tight text-foreground font-poppins">
          {tBilling('issuedInvoicesList')}
        </h2>
        <button 
          type="button" 
          onClick={() => {
            setStatusFilter('ALL');
            router.replace(pathname, { scroll: false });
            refetch();
            addToast(tToasts('issuedInvoicesRefreshed'), 'success');
          }} 
          disabled={isFetching}
          className="w-7 h-7 rounded-full border border-muted-foreground/40 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/60 transition-colors cursor-pointer bg-transparent outline-none focus:outline-none disabled:opacity-50"
          aria-label={tBilling('issuedInvoicesList')}
        >
          <RefreshCcw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Filters */}
      <div data-tour="billing-filters" className="shrink-0 flex flex-wrap items-center justify-between gap-3 mb-6 w-full">
        {/* Search Input */}
        <SearchInput
          placeholder={tBilling('searchPlaceholderInvoices')}
          containerClassName="w-full lg:flex-1 lg:max-w-xl"
          className="h-10 rounded-full text-sm font-poppins"
        />

        <div className="flex items-center gap-3 w-full lg:w-auto lg:ml-auto">
          {/* Status Filter */}
          <Select 
            value={statusFilter} 
            onValueChange={(val) => setStatusFilter(val as InvoiceStatus | 'ALL')}
          >
            <SelectTrigger className="!h-10 w-full lg:w-40 bg-card border-border rounded-full text-xs font-medium text-foreground justify-center gap-2 hover:bg-secondary/50 font-poppins">
              <SelectValue placeholder={tBilling('colStatus')} />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border text-popover-foreground font-poppins">
              <SelectItem value="ALL">{tBilling('allStatuses')}</SelectItem>
              {INVOICE_STATUSES.map(status => (
                <SelectItem key={status} value={status}>
                  {formatInvoiceStatus(status, tEnums)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      <div data-tour="billing-table" className="flex flex-col flex-1 min-h-0 overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center text-muted-foreground font-poppins">{tBilling('loadingInvoices')}</div>
        ) : isError ? (
          <div className="py-20 text-center text-destructive font-poppins">{tBilling('failedToLoadInvoices')}</div>
        ) : (
          <IssuedInvoicesTable
            invoices={invoices}
            page={urlPage}
            limit={limit}
            total={total}
            onPageChange={(newPage) => {
              const params = new URLSearchParams(searchParams.toString());
              params.set('page', newPage.toString());
              router.replace(`${pathname}?${params.toString()}`, { scroll: false });
            }}
            onLimitChange={setLimit}
            onViewDetail={(invoice) => {
              router.push(`/billing/invoices/${invoice.id}`);
            }}
          />
        )}
      </div>
    </div>
  );
}
