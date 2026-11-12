import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { housekeepingApi, HouseKeepingTaskFilters } from '@/lib/api/housekeeping.api';
import { usersApi } from '@/lib/api/users.api';
import {
  CreateHouseKeepingTaskPayload,
  UpdateTaskStatusPayload,
} from '@/types/housekeeping';

export const housekeepingKeys = {
  all: ['housekeeping-tasks'] as const,
  lists: () => [...housekeepingKeys.all, 'list'] as const,
  list: (filters: HouseKeepingTaskFilters) => [...housekeepingKeys.lists(), filters] as const,
  details: () => [...housekeepingKeys.all, 'detail'] as const,
  detail: (id: number) => [...housekeepingKeys.details(), id] as const,
};

export function useHousekeepingTasksQuery(filters: HouseKeepingTaskFilters) {
  return useQuery({
    queryKey: housekeepingKeys.list(filters),
    queryFn: () => housekeepingApi.getTasks(filters),
    placeholderData: keepPreviousData,
  });
}

export function useHousekeepingTaskDetailQuery(id: number, enabled = true) {
  return useQuery({
    queryKey: housekeepingKeys.detail(id),
    queryFn: () => housekeepingApi.getTaskById(id),
    enabled: enabled && !!id && id > 0,
  });
}

export function useHousekeepingStatsQuery() {
  return useQuery({
    queryKey: [...housekeepingKeys.all, 'stats'],
    queryFn: () => housekeepingApi.getStats(),
    placeholderData: keepPreviousData,
  });
}

export function useHousekeepingStaffQuery() {
  return useQuery({
    queryKey: ['users', 'housekeeping-staff'],
    queryFn: () => usersApi.getByRole('HOUSE_KEEPING'),
    placeholderData: keepPreviousData,
  });
}

export function useCreateHousekeepingTaskMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateHouseKeepingTaskPayload) => housekeepingApi.createTask(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: housekeepingKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
    },
  });
}

export function useUpdateHousekeepingTaskStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateTaskStatusPayload }) =>
      housekeepingApi.updateTaskStatus(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: housekeepingKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: housekeepingKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
    },
  });
}

