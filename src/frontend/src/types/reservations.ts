// frontend/src/types/reservations.ts
import { RoomType, RoomStatus } from './rooms';
import { Folio, FolioCategory } from './folio';
import { HouseKeepingTask } from './housekeeping';
import { PaymentMethod, Invoice } from './invoices';

export type ReservationStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'CHECKED_OUT'
  | 'CANCELLED'
  | 'NO_SHOW';

export type ReservationSource = 'WALK_IN' | 'PHONE' | 'ONLINE';

// Embedded light structures inside reservation payload summaries
export interface CompactRoom {
  id: number;
  number: string;
  type: RoomType | string;
  floor?: number;
  basePrice?: string;
  baseRate?: string;
  status: RoomStatus;
}

export interface CompactGuest {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  idType?: 'FAYDA' | 'PASSPORT' | null;
  idCode?: string | null;
  idUrl?: string | null;
}

export interface CompactCreator {
  id: number;
  firstName: string;
  lastName: string;
  role: string;
}

export interface FolioItemSummary {
  id: number;
  description: string;
  amount: string;
  category: FolioCategory;
}

export interface FolioSummary {
  unbilledTotal: string;
  unbilledItems: FolioItemSummary[];
}

export interface Reservation {
  id: number;
  status: ReservationStatus;
  source: ReservationSource;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  children: number;
  totalAmount: string;
  notes: string | null;
  roomId: number;
  guestId: number;
  createdById: number;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  room: CompactRoom;
  guest: CompactGuest;
  createdBy: CompactCreator;
  createdAt: string;
  updatedAt: string;
  folioSummary?: FolioSummary;
}

// Creation Payload Context
export interface CreateReservationPayload {
  guestId: number;       // Required: positive integer referencing active guest
  roomId: number;        // Required: positive integer referencing active room
  checkIn: string;       // YYYY-MM-DD
  checkOut: string;      // YYYY-MM-DD (must be after checkIn)
  adults?: number;       // Default: 1
  children?: number;     // Default: 0
  source?: ReservationSource; // Default: WALK_IN
  notes?: string | null;
}

// Modify Payload Context (Only allowed when PENDING or CONFIRMED)
export interface UpdateReservationPayload {
  checkIn?: string;
  checkOut?: string;
  roomId?: number;
  adults?: number;
  children?: number;
  notes?: string | null;
}

// Extend Stay Payload Context (Only allowed when CHECKED_IN)
export interface ExtendStayPayload {
  checkOut: string;      // YYYY-MM-DD (must be after current checkOut)
}

// Prepayment Payload Context (Only allowed when PENDING or CONFIRMED)
export interface PrepaymentPayload {
  amount: number;
  method: PaymentMethod;
  reference?: string;
}

// Status Transition Payload
export interface ChangeReservationStatusPayload {
  status: 'CONFIRMED' | 'CANCELLED' | 'NO_SHOW';
  note?: string; // Optional cancellation reason appended to Notes field
}

// Check-out payload
export interface CheckOutPayload {
  express?: boolean;
}

// API List Response Structures
export interface ReservationListResponse {
  status: 'success';
  message: string;
  data: Reservation[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface SingleReservationResponse {
  status: 'success';
  message: string;
  data: Reservation;
}

export interface CheckInResponse {
  status: 'success';
  message: string;
  data: Reservation & { folio: Folio };
}

export interface CheckOutResponse {
  status: 'success';
  message: string;
  data: Reservation & { folio: Folio; housekeepingTask: HouseKeepingTask };
}

export interface CheckoutSummaryData {
  subtotal: string;
  serviceCharge: string;
  vat: string;
  totalCharges: string;
  totalPaid: string;
  remainingBalance: string;
  uninvoicedItemCount: number;
  unpaidInvoiceCount: number;
}

export interface CheckoutSummaryResponse {
  status: 'success';
  data: CheckoutSummaryData;
}

export interface FinalizeCheckoutPayload {
  payment?: {
    amount: number;
    method: PaymentMethod;
    reference?: string;
  };
}

export interface FinalizeCheckoutResponse {
  status: 'success';
  message: string;
  data: {
    settled: boolean;
    remainingBalance: string;
    reservation?: Reservation;
    invoice?: Invoice;
    housekeepingTask?: HouseKeepingTask;
  };
}

export interface ReservationStats {
  pending: number;
  confirmed: number;
  checkedIn: number;
  checkedOut: number;
  cancelled: number;
  noShow: number;
  total: number;
}

export interface ReservationStatsResponse {
  status: 'success';
  message?: string;
  data: ReservationStats;
}