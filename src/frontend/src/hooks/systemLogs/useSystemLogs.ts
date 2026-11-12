// frontend/src/hooks/systemLogs/useSystemLogs.ts
import { useQuery } from '@tanstack/react-query';
import { systemLogsApi } from '@/lib/api/systemLogs.api';
import { SystemLogsListQueryParams } from '@/types/systemLogs';

export function useSystemLogsSummaryQuery(params?: { from?: string; to?: string }, enabled = true) {
  return useQuery({
    queryKey: ['systemLogs', 'summary', params],
    queryFn: () => systemLogsApi.getSummary(params),
    enabled,
  });
}

export function useSystemLogsQuery(params?: SystemLogsListQueryParams, enabled = true) {
  return useQuery({
    queryKey: ['systemLogs', 'list', params],
    queryFn: () => systemLogsApi.getLogs(params),
    enabled,
  });
}
