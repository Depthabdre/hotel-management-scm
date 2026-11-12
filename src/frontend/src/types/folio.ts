export type FolioCategory = 'ROOM' | 'RESTAURANT' | 'MINIBAR' | 'LAUNDRY' | 'SPA' | 'OTHER' | string;

export type FolioStatus = 'OPEN' | 'CLOSED';

export interface FolioItem {
  id: number;
  category: FolioCategory;
  amount: string;
  createdAt: string;
  description: string;
}

export interface Folio {
  id: number;
  status: FolioStatus;
  reservationId: number;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  total: number;
  items: FolioItem[];
}

export interface AddFolioItemPayload {
  description: string;
  category: FolioCategory;
  quantity?: number;
  unitPrice?: number;
  amount?: number;
}

export interface AddFolioItemsPayload {
  items: AddFolioItemPayload[];
}

export interface FolioResponse {
  status: 'success';
  message: string;
  data: Folio;
}
