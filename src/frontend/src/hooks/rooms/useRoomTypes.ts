// frontend/src/hooks/rooms/useRoomTypes.ts
import {
  keepPreviousData,
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { roomTypesApi } from '@/lib/api/room-types.api';
import {
  CreateRoomTypePayload,
  UpdateRoomTypePayload,
  RoomTypeFilters,
} from '@/types/room-types';

export const roomTypeKeys = {
  all: ['room-types'] as const,
  lists: () => [...roomTypeKeys.all, 'list'] as const,
  list: (filters: RoomTypeFilters) => [...roomTypeKeys.lists(), filters] as const,
  infinites: () => [...roomTypeKeys.all, 'infinite'] as const,
  infinite: (filters: RoomTypeFilters) => [...roomTypeKeys.infinites(), filters] as const,
  details: () => [...roomTypeKeys.all, 'detail'] as const,
  detail: (id: number | string) => [...roomTypeKeys.details(), id] as const,
  amenities: (filters: { search?: string; includeInactive?: boolean }) =>
    [...roomTypeKeys.all, 'amenities', filters] as const,
};

// ==========================================
// QUERIES (GET & INFINITE LAZY LOADING)
// ==========================================

export function useRoomTypesQuery(filters: RoomTypeFilters = {}) {
  return useQuery({
    queryKey: roomTypeKeys.list(filters),
    queryFn: () => roomTypesApi.getRoomTypes(filters),
    placeholderData: keepPreviousData,
  });
}

export function useInfiniteRoomTypesQuery(filters: RoomTypeFilters = {}) {
  return useInfiniteQuery({
    queryKey: roomTypeKeys.infinite(filters),
    queryFn: ({ pageParam = 1 }) =>
      roomTypesApi.getRoomTypes({ ...filters, page: pageParam as number, limit: 10 }),
    getNextPageParam: (lastPage) => {
      const { page, limit, total } = lastPage.meta;
      const totalPages = Math.ceil(total / limit);
      return page < totalPages ? page + 1 : undefined;
    },
    initialPageParam: 1,
  });
}

export function useRoomTypeDetailQuery(id: number | string, enabled = true) {
  return useQuery({
    queryKey: roomTypeKeys.detail(id),
    queryFn: () => roomTypesApi.getRoomTypeById(id),
    enabled: enabled && (typeof id === 'number' ? id > 0 : Boolean(id)),
  });
}

export function useAmenitiesQuery(filters: { search?: string; includeInactive?: boolean } = {}) {
  return useQuery({
    queryKey: roomTypeKeys.amenities(filters),
    queryFn: () => roomTypesApi.getAmenities(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes cache for catalogue
  });
}

// ==========================================
// MUTATIONS (POST, PATCH, DELETE, ACTIVATE, UPLOAD)
// ==========================================

export function useCreateRoomTypeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateRoomTypePayload) => roomTypesApi.createRoomType(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: roomTypeKeys.all });
    },
  });
}

export function useUpdateRoomTypeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateRoomTypePayload }) =>
      roomTypesApi.updateRoomType(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: roomTypeKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: roomTypeKeys.all });
    },
  });
}

export function useDeactivateRoomTypeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => roomTypesApi.deactivateRoomType(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: roomTypeKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: roomTypeKeys.all });
    },
  });
}

export function useActivateRoomTypeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => roomTypesApi.activateRoomType(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: roomTypeKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: roomTypeKeys.all });
    },
  });
}

export function useUploadRoomTypeImageMutation() {
  return useMutation({
    mutationFn: (file: File) => roomTypesApi.uploadImage(file),
  });
}
