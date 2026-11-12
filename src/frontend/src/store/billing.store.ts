import { create } from 'zustand';
import { InvoiceStatus } from '@/types/invoices';

export type BillingTab = 'issued' | 'unbilled';

interface BillingState {
  activeTab: BillingTab;
  searchQuery: string;
  statusFilter: InvoiceStatus | 'ALL';
  setActiveTab: (tab: BillingTab) => void;
  setSearchQuery: (query: string) => void;
  setStatusFilter: (status: InvoiceStatus | 'ALL') => void;
}

export const useBillingStore = create<BillingState>((set) => ({
  activeTab: 'issued',
  searchQuery: '',
  statusFilter: 'ALL',
  setActiveTab: (tab) => set({ activeTab: tab }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setStatusFilter: (status) => set({ statusFilter: status }),
}));
