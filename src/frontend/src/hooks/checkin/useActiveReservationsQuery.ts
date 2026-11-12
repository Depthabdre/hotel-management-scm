// frontend/src/hooks/checkin/useActiveReservationsQuery.ts
import { useReservationsQuery } from '@/hooks/reservations/useReservations';
import { Reservation } from '@/types/reservations';

interface ActiveReservationsResult {
  data: Reservation[];
  total: number;
  isLoading: boolean;
  isFetching: boolean;
  refetch: () => void;
}

export interface ActiveReservationsFilters {
  status?: string;
  search?: string;
  from?: string;
  to?: string;
  page: number;
  limit: number;
}

export function useActiveReservationsQuery(filters: ActiveReservationsFilters): ActiveReservationsResult {
  const { status, search, from, to, page, limit } = filters;

  // If a specific status is chosen, query that status.
  // If empty ("All Active"), query both 'CONFIRMED,CHECKED_IN' together with server-side pagination.
  const targetStatus = status || 'CONFIRMED,CHECKED_IN';

  const query = useReservationsQuery({
    status: targetStatus,
    search: search ? search.trim() : undefined,
    from,
    to,
    page,
    limit,
  });

  return {
    data: query.data?.data ?? [],
    total: query.data?.meta?.total ?? 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  };
}
