// frontend/src/hooks/pricing/useSeasonalPrices.ts
import { useQuery, useMutation, useQueryClient, UseQueryResult } from '@tanstack/react-query';
import { pricingApi, SeasonalPriceFilters } from '@/lib/api/pricing.api';
import { 
  CreateSeasonalPricePayload, 
  UpdateSeasonalPricePayload,
  SeasonalPriceListResponse,
  SeasonalPriceResponse 
} from '@/types/pricing';
import { HmsError } from '@/types/error';
import { roomTypeKeys } from '@/hooks/rooms/useRoomTypes';
import { roomKeys } from '@/hooks/rooms/useRooms';

export const seasonalPriceKeys = {
  all: ['seasonal-prices'] as const,
  lists: () => [...seasonalPriceKeys.all, 'list'] as const,
  list: (filters: SeasonalPriceFilters) => [...seasonalPriceKeys.lists(), filters] as const,
  details: () => [...seasonalPriceKeys.all, 'detail'] as const,
  detail: (id: number) => [...seasonalPriceKeys.details(), id] as const,
};

// ==========================================
// QUERIES (GET) 
// ==========================================

export function useSeasonalPricesQuery(
  filters: SeasonalPriceFilters
): UseQueryResult<SeasonalPriceListResponse, HmsError> {
  return useQuery<SeasonalPriceListResponse, HmsError>({
    queryKey: seasonalPriceKeys.list(filters),
    queryFn: () => pricingApi.getSeasonalPrices(filters),
  });
}

export function useSeasonalPriceDetailQuery(
  id: number, 
  enabled = true
): UseQueryResult<SeasonalPriceResponse, HmsError> {
  return useQuery<SeasonalPriceResponse, HmsError>({
    queryKey: seasonalPriceKeys.detail(id),
    queryFn: () => pricingApi.getSeasonalPriceById(id),
    enabled: enabled && !!id,
  });
}

// ==========================================
// MUTATIONS (POST, PATCH, DELETE)
// ==========================================

export function useCreateSeasonalPriceMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateSeasonalPricePayload) => 
      pricingApi.createSeasonalPrice(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: seasonalPriceKeys.all });
      queryClient.invalidateQueries({ queryKey: roomTypeKeys.all });
      queryClient.invalidateQueries({ queryKey: roomKeys.all });
    },
  });
}

export function useUpdateSeasonalPriceMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateSeasonalPricePayload }) => 
      pricingApi.updateSeasonalPrice(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: seasonalPriceKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: seasonalPriceKeys.all });
      queryClient.invalidateQueries({ queryKey: roomTypeKeys.all });
      queryClient.invalidateQueries({ queryKey: roomKeys.all });
    },
  });
}

export function useDeleteSeasonalPriceMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => pricingApi.deleteSeasonalPrice(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: seasonalPriceKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: seasonalPriceKeys.all });
      queryClient.invalidateQueries({ queryKey: roomTypeKeys.all });
      queryClient.invalidateQueries({ queryKey: roomKeys.all });
    },
  });
}