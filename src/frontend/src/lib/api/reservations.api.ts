// frontend/src/lib/api/reservations.api.ts
import { api } from './axios.instance';
import {
  Reservation,
  ReservationListResponse,
  SingleReservationResponse,
  CreateReservationPayload,
  UpdateReservationPayload,
  ExtendStayPayload,
  PrepaymentPayload,
  ChangeReservationStatusPayload,
  CheckOutPayload,
  CheckInResponse,
  CheckOutResponse,
  ReservationStatus,
  ReservationSource,
  CheckoutSummaryResponse,
  FinalizeCheckoutPayload,
  FinalizeCheckoutResponse,
  ReservationStatsResponse,
} from '@/types/reservations';
import { FolioResponse, AddFolioItemsPayload } from '@/types/folio';
import { RoomListResponse } from '@/types/rooms';

const BASE_URL = '/api/v1/reservations';

export interface ReservationFilters {
  status?: ReservationStatus | ReservationStatus[] | string;
  search?: string;
  roomId?: number;
  guestId?: number;
  from?: string;
  to?: string;
  source?: ReservationSource;
  hasUnbilledItems?: boolean;
  page?: number;
  limit?: number;
}

export interface RoomAvailabilityParams {
  from: string;
  to: string;
  type?: string;
  page?: number;
  limit?: number;
}

export const reservationsApi = {
  // 1. List & Search reservations (with filters & pagination)
  getReservations: async (filters: ReservationFilters = {}): Promise<ReservationListResponse> => {
    const formattedParams = {
      ...filters,
      status: Array.isArray(filters.status) ? filters.status.join(',') : filters.status,
    };
    const { data } = await api.get<ReservationListResponse>(BASE_URL, { params: formattedParams });
    return data;
  },

  // 1b. Get aggregated reservation status counts/stats from backend
  getReservationStats: async (): Promise<ReservationStatsResponse> => {
    const { data } = await api.get<ReservationStatsResponse>(`${BASE_URL}/stats`);
    return data;
  },

  // 2. Get single reservation by ID
  getReservationById: async (id: number): Promise<SingleReservationResponse> => {
    const { data } = await api.get<SingleReservationResponse>(`${BASE_URL}/${id}`);
    return data;
  },

  // 3. Create a reservation
  createReservation: async (payload: CreateReservationPayload): Promise<SingleReservationResponse> => {
    const { data } = await api.post<SingleReservationResponse>(BASE_URL, payload);
    return data;
  },

  // 4. Modify reservation metadata (Allowed only while status is PENDING or CONFIRMED)
  updateReservation: async (id: number, payload: UpdateReservationPayload): Promise<SingleReservationResponse> => {
    const { data } = await api.patch<SingleReservationResponse>(`${BASE_URL}/${id}`, payload);
    return data;
  },

  // 5. Transition reservation status (e.g. CONFIRM, CANCEL, NO_SHOW)
  changeReservationStatus: async (id: number, payload: ChangeReservationStatusPayload): Promise<SingleReservationResponse> => {
    const { data } = await api.patch<SingleReservationResponse>(`${BASE_URL}/${id}/status`, payload);
    return data;
  },

  // 5a. Record prepayment / deposit (CONFIRMS a PENDING booking, records deposit on Folio)
  recordPrepayment: async (id: number, payload: PrepaymentPayload): Promise<SingleReservationResponse> => {
    const { data } = await api.post<SingleReservationResponse>(`${BASE_URL}/${id}/prepayment`, payload);
    return data;
  },

  // 5b. Extend a checked-in stay (CHECKED_IN only, adds extra night folio charge)
  extendStay: async (id: number, payload: ExtendStayPayload): Promise<SingleReservationResponse> => {
    const { data } = await api.patch<SingleReservationResponse>(`${BASE_URL}/${id}/extend`, payload);
    return data;
  },

  // 5c. Reinstate a no-show reservation (NO_SHOW -> CONFIRMED)
  reinstate: async (id: number): Promise<SingleReservationResponse> => {
    const { data } = await api.post<SingleReservationResponse>(`${BASE_URL}/${id}/reinstate`);
    return data;
  },

  // 6. Query room availability by date range with optional pagination and type filtering
  checkRoomAvailability: async (
    paramsOrFrom: string | RoomAvailabilityParams,
    maybeTo?: string
  ): Promise<RoomListResponse> => {
    let params: Record<string, unknown> = {};
    if (typeof paramsOrFrom === 'string') {
      params = { from: paramsOrFrom, to: maybeTo };
    } else {
      params = {
        from: paramsOrFrom.from,
        to: paramsOrFrom.to,
        ...(paramsOrFrom.type && paramsOrFrom.type !== 'ALL' ? { type: paramsOrFrom.type } : {}),
        ...(paramsOrFrom.page ? { page: paramsOrFrom.page } : {}),
        ...(paramsOrFrom.limit ? { limit: paramsOrFrom.limit } : {}),
      };
    }
    const { data } = await api.get<RoomListResponse>('/api/v1/rooms/availability', { params });
    return data;
  },

  // 7. Check-in a reservation (CONFIRMED -> CHECKED_IN)
  checkIn: async (id: number): Promise<CheckInResponse> => {
    const { data } = await api.post<CheckInResponse>(`${BASE_URL}/${id}/check-in`);
    return data;
  },

  // 8. Check-out a reservation (CHECKED_IN -> CHECKED_OUT)
  checkOut: async (id: number, payload?: CheckOutPayload): Promise<CheckOutResponse> => {
    const { data } = await api.post<CheckOutResponse>(`${BASE_URL}/${id}/check-out`, payload ?? {});
    return data;
  },

  // 9. Get folio for a reservation
  getFolio: async (id: number): Promise<FolioResponse> => {
    const { data } = await api.get<FolioResponse>(`${BASE_URL}/${id}/folio`);
    return data;
  },

  // 10. Add charge items to the folio
  addFolioItems: async (id: number, payload: AddFolioItemsPayload): Promise<FolioResponse> => {
    const { data } = await api.post<FolioResponse>(`${BASE_URL}/${id}/folio/items`, payload);
    return data;
  },

  // 11. Get server-computed checkout financial summary
  getCheckoutSummary: async (id: number): Promise<CheckoutSummaryResponse> => {
    const { data } = await api.get<CheckoutSummaryResponse>(`${BASE_URL}/${id}/checkout-summary`);
    return data;
  },

  // 12. Atomic finalize checkout (invoice + payment + checkout in one transaction)
  finalizeCheckout: async (id: number, payload: FinalizeCheckoutPayload): Promise<FinalizeCheckoutResponse> => {
    const { data } = await api.post<FinalizeCheckoutResponse>(`${BASE_URL}/${id}/finalize-checkout`, payload);
    return data;
  },

  // 13. Fetch ALL reservations for a given status, exhausting all pages
  fetchAllByStatus: async (
    status: ReservationStatus,
    from?: string,
    to?: string,
  ): Promise<Reservation[]> => {
    const all: Reservation[] = [];
    let page = 1;

    while (true) {
      const resp = await reservationsApi.getReservations({ status, from, to, page, limit: 100 });
      all.push(...resp.data);
      if (all.length >= resp.meta.total) break;
      page++;
    }

    return all;
  },
};