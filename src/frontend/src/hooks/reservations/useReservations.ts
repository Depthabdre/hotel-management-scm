import { keepPreviousData, useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reservationsApi, ReservationFilters } from '@/lib/api/reservations.api';
import {
  CreateReservationPayload,
  UpdateReservationPayload,
  ExtendStayPayload,
  PrepaymentPayload,
  ChangeReservationStatusPayload,
  CheckOutPayload,
  FinalizeCheckoutPayload,
} from '@/types/reservations';
import { AddFolioItemsPayload } from '@/types/folio';
import { roomKeys } from '@/hooks/rooms/useRooms';
import { invoiceKeys } from '@/hooks/invoices/useInvoices';

// --- Query Key Factory ---
export const reservationKeys = {
  all: ['reservations'] as const,
  lists: () => [...reservationKeys.all, 'list'] as const,
  list: (filters: ReservationFilters) => [...reservationKeys.lists(), filters] as const,
  stats: () => [...reservationKeys.all, 'stats'] as const,
  details: () => [...reservationKeys.all, 'detail'] as const,
  detail: (id: number) => [...reservationKeys.details(), id] as const,
  folio: (id: number) => [...reservationKeys.all, 'folio', id] as const,
  checkoutSummary: (id: number) => [...reservationKeys.all, 'checkout-summary', id] as const,
  availability: (from: string, to: string) => ['rooms', 'availability', { from, to }] as const,
  infiniteAvailability: (from: string, to: string, type?: string, limit?: number) =>
    ['rooms', 'availability', 'infinite', { from, to, type, limit }] as const,
};

// ==========================================
// QUERIES (GET)
// ==========================================

export function useReservationsQuery(filters: ReservationFilters, enabled = true) {
  return useQuery({
    queryKey: reservationKeys.list(filters),
    queryFn: () => reservationsApi.getReservations(filters),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useReservationStatsQuery(enabled = true) {
  return useQuery({
    queryKey: reservationKeys.stats(),
    queryFn: () => reservationsApi.getReservationStats(),
    enabled,
  });
}

export function useReservationDetailQuery(id: number, enabled = true) {
  return useQuery({
    queryKey: reservationKeys.detail(id),
    queryFn: () => reservationsApi.getReservationById(id),
    enabled: enabled && Boolean(id),
  });
}

export function useRoomAvailabilityQuery(from: string, to: string, enabled = true) {
  return useQuery({
    queryKey: reservationKeys.availability(from, to),
    queryFn: () => reservationsApi.checkRoomAvailability(from, to),
    enabled: enabled && !!from && !!to && new Date(to) > new Date(from),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });
}

export function useInfiniteRoomAvailabilityQuery(
  from: string,
  to: string,
  type?: string,
  limit = 10,
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: reservationKeys.infiniteAvailability(from, to, type, limit),
    queryFn: ({ pageParam = 1 }) =>
      reservationsApi.checkRoomAvailability({
        from,
        to,
        type: type && type !== 'ALL' ? type : undefined,
        page: pageParam as number,
        limit,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const page = lastPage?.meta?.page ?? allPages.length;
      const limitVal = lastPage?.meta?.limit ?? limit;
      const total = lastPage?.meta?.total;

      if (total !== undefined) {
        const totalPages = Math.ceil(total / limitVal);
        return page < totalPages ? page + 1 : undefined;
      }

      if (lastPage?.data && lastPage.data.length === limitVal) {
        return page + 1;
      }
      return undefined;
    },
    enabled: enabled && !!from && !!to && new Date(to) > new Date(from),
    staleTime: 1000 * 30,
  });
}

export function useFolioQuery(id: number, enabled = true) {
  return useQuery({
    queryKey: reservationKeys.folio(id),
    queryFn: () => reservationsApi.getFolio(id),
    enabled: enabled && Boolean(id),
  });
}

export function useCheckoutSummaryQuery(id: number, enabled = false) {
  return useQuery({
    queryKey: reservationKeys.checkoutSummary(id),
    queryFn: () => reservationsApi.getCheckoutSummary(id),
    enabled: enabled && Boolean(id),
  });
}

// ==========================================
// MUTATIONS (POST / PATCH / DELETE)
// ==========================================

export function useCreateReservationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateReservationPayload) => reservationsApi.createReservation(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reservationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ['rooms', 'availability'] });
    },
  });
}

export function useUpdateReservationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateReservationPayload }) =>
      reservationsApi.updateReservation(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: reservationKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: reservationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ['rooms', 'availability'] });
    },
  });
}

export function useChangeReservationStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: ChangeReservationStatusPayload }) =>
      reservationsApi.changeReservationStatus(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: reservationKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: reservationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ['rooms', 'availability'] });
    },
  });
}

export function useRecordPrepaymentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: PrepaymentPayload }) =>
      reservationsApi.recordPrepayment(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: reservationKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: reservationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: reservationKeys.folio(id) });
      queryClient.invalidateQueries({ queryKey: reservationKeys.checkoutSummary(id) });
      queryClient.invalidateQueries({ queryKey: ['rooms', 'availability'] });
    },
  });
}

export function useExtendStayMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: ExtendStayPayload }) =>
      reservationsApi.extendStay(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: reservationKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: reservationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: reservationKeys.folio(id) });
      queryClient.invalidateQueries({ queryKey: reservationKeys.checkoutSummary(id) });
      queryClient.invalidateQueries({ queryKey: ['rooms', 'availability'] });
    },
  });
}

export function useReinstateReservationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => reservationsApi.reinstate(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: reservationKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: reservationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ['rooms', 'availability'] });
    },
  });
}

// ==========================================
// CHECK-IN / CHECK-OUT / FOLIO MUTATIONS
// ==========================================

export function useCheckInMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => reservationsApi.checkIn(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: reservationKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: reservationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ['rooms', 'availability'] });
      queryClient.invalidateQueries({ queryKey: roomKeys.lists() });
    },
  });
}

export function useCheckOutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload?: CheckOutPayload }) =>
      reservationsApi.checkOut(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: reservationKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: reservationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: reservationKeys.folio(id) });
      queryClient.invalidateQueries({ queryKey: ['rooms', 'availability'] });
      queryClient.invalidateQueries({ queryKey: roomKeys.lists() });
    },
  });
}

export function useFinalizeCheckoutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: FinalizeCheckoutPayload }) =>
      reservationsApi.finalizeCheckout(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: reservationKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: reservationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: reservationKeys.folio(id) });
      queryClient.invalidateQueries({ queryKey: reservationKeys.checkoutSummary(id) });
      queryClient.invalidateQueries({ queryKey: invoiceKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ['rooms', 'availability'] });
      queryClient.invalidateQueries({ queryKey: roomKeys.lists() });
    },
  });
}

export function useAddFolioItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AddFolioItemsPayload }) =>
      reservationsApi.addFolioItems(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: reservationKeys.folio(id) });
      queryClient.invalidateQueries({ queryKey: reservationKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: reservationKeys.checkoutSummary(id) });
      queryClient.invalidateQueries({ queryKey: reservationKeys.lists() });
    },
  });
}
