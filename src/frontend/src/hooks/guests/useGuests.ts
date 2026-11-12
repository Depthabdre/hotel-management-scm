// frontend/src/hooks/guests/useGuests.ts
import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { guestsApi, GuestFilters } from '@/lib/api/guests.api';
import { CreateGuestPayload, UpdateGuestPayload } from '@/types/guests';

// --- Query Key Factory ---
export const guestKeys = {
  all: ['guests'] as const,
  lists: () => [...guestKeys.all, 'list'] as const,
  list: (filters: GuestFilters) => [...guestKeys.lists(), filters] as const,
  details: () => [...guestKeys.all, 'detail'] as const,
  detail: (id: number) => [...guestKeys.details(), id] as const,
};

// ==========================================
// QUERIES (GET)
// ==========================================

export function useGuestsQuery(filters: GuestFilters) {
  return useQuery({
    queryKey: guestKeys.list(filters),
    queryFn: () => guestsApi.getGuests(filters),
    placeholderData: keepPreviousData,
  });
}

export function useGuestDetailQuery(id: number, enabled = true) {
  return useQuery({
    queryKey: guestKeys.detail(id),
    queryFn: () => guestsApi.getGuestById(id),
    enabled: enabled && !!id && id > 0,
  });
}

// ==========================================
// MUTATIONS (POST, PATCH)
// ==========================================

export function useCreateGuestMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateGuestPayload) => guestsApi.createGuest(payload),
    onSuccess: () => {
      // Invalidate all listing caches so the new guest appears instantly
      queryClient.invalidateQueries({ queryKey: guestKeys.lists() });
    },
  });
}

export function useUpdateGuestMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateGuestPayload }) =>
      guestsApi.updateGuest(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: guestKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: guestKeys.lists() });
    },
  });
}

export function useUploadGuestIdPhotoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, formData }: { id: number; formData: FormData }) =>
      guestsApi.uploadGuestIdPhoto(id, formData),
    onSuccess: (response, { id }) => {
      if (response?.data) {
        queryClient.setQueryData(guestKeys.detail(id), (old: unknown) => {
          if (!old || typeof old !== 'object') return response;
          const oldData = old as { data?: Record<string, unknown> };
          return {
            ...oldData,
            data: {
              ...(oldData.data || {}),
              ...response.data,
            },
          };
        });
      }
      queryClient.invalidateQueries({ queryKey: guestKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: guestKeys.lists() });
    },
  });
}