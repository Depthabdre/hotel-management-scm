// frontend/src/hooks/rooms/useRooms.ts
import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { roomsApi, RoomFilters } from '@/lib/api/rooms.api';
import { CreateRoomPayload, UpdateRoomPayload, UpdateRoomStatusPayload } from '@/types/rooms';

// --- Query Key Factory ---
// This ensures cache keys are consistent across the app
export const roomKeys = {
  all: ['rooms'] as const,
  lists: () => [...roomKeys.all, 'list'] as const,
  list: (filters: RoomFilters) => [...roomKeys.lists(), filters] as const,
  details: () => [...roomKeys.all, 'detail'] as const,
  detail: (id: number) => [...roomKeys.details(), id] as const,
  availability: () => [...roomKeys.all, 'availability'] as const,
  stats: () => [...roomKeys.all, 'stats'] as const,
  pricePreview: (id: number, from: string, to: string) => [...roomKeys.detail(id), 'price', from, to] as const,
};

// ==========================================
// QUERIES (GET)
// ==========================================

export function useRoomsQuery(filters: RoomFilters) {
  return useQuery({
    queryKey: roomKeys.list(filters),
    queryFn: () => roomsApi.getRooms(filters),
    placeholderData: keepPreviousData,
  });
}

export function useRoomDetailQuery(id: number, enabled = true) {
  return useQuery({
    queryKey: roomKeys.detail(id),
    queryFn: () => roomsApi.getRoomById(id),
    enabled, // Allows us to pass a null/0 ID and not fetch until ready
  });
}

export function useAvailableRoomsQuery() {
  return useQuery({
    queryKey: roomKeys.availability(),
    queryFn: () => roomsApi.getAvailableRooms(),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });
}

export function useRoomStatsQuery() {
  return useQuery({
    queryKey: roomKeys.stats(),
    queryFn: () => roomsApi.getStats(),
  });
}

export function useRoomPricePreview(id: number, from: string, to: string) {
  return useQuery({
    queryKey: roomKeys.pricePreview(id, from, to),
    queryFn: () => roomsApi.getPricePreview(id, from, to),
    enabled: !!id && !!from && !!to, // Only run if all dates are provided
  });
}

// ==========================================
// MUTATIONS (POST, PATCH, DELETE) - DUMMY-FREE SPEC
// ==========================================

export function useCreateRoomMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateRoomPayload) => roomsApi.createRoom(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: roomKeys.all, refetchType: 'all' });
      await queryClient.invalidateQueries({ queryKey: ['room-types'], refetchType: 'all' });
      await queryClient.refetchQueries({ queryKey: roomKeys.all, type: 'active' });
    },
  });
}

// Accept id and payload on execution rather than initialization
export function useUpdateRoomMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateRoomPayload }) => 
      roomsApi.updateRoom(id, payload),
    onSuccess: async (_, { id }) => {
      await queryClient.invalidateQueries({ queryKey: roomKeys.detail(id), refetchType: 'all' });
      await queryClient.invalidateQueries({ queryKey: roomKeys.all, refetchType: 'all' });
      await queryClient.invalidateQueries({ queryKey: ['room-types'], refetchType: 'all' });
      await queryClient.refetchQueries({ queryKey: roomKeys.all, type: 'active' });
    },
  });
}

// Accept id and status payload on execution
export function useUpdateRoomStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateRoomStatusPayload }) => 
      roomsApi.updateRoomStatus(id, payload),
    onSuccess: async (_, { id }) => {
      await queryClient.invalidateQueries({ queryKey: roomKeys.detail(id), refetchType: 'all' });
      await queryClient.invalidateQueries({ queryKey: roomKeys.all, refetchType: 'all' });
      await queryClient.refetchQueries({ queryKey: roomKeys.all, type: 'active' });
    },
  });
}

// Accept target ID directly on execution
export function useDeactivateRoomMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => roomsApi.deactivateRoom(id),
    onSuccess: async (_, id) => {
      await queryClient.invalidateQueries({ queryKey: roomKeys.detail(id), refetchType: 'all' });
      await queryClient.invalidateQueries({ queryKey: roomKeys.all, refetchType: 'all' });
      await queryClient.invalidateQueries({ queryKey: ['room-types'], refetchType: 'all' });
      await queryClient.refetchQueries({ queryKey: roomKeys.all, type: 'active' });
    },
  });
}
