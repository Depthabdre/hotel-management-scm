import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { auditApi } from '@/lib/api/audit.api';
import { AuditLogFilters } from '@/types/audit';

export const auditKeys = {
  all: ['audit-logs'] as const,
  lists: () => [...auditKeys.all, 'list'] as const,
  list: (filters: AuditLogFilters) => [...auditKeys.lists(), filters] as const,
};

export function useAuditLogsQuery(filters: AuditLogFilters = {}) {
  return useQuery({
    queryKey: auditKeys.list(filters),
    queryFn: () => auditApi.getLogs(filters),
    placeholderData: keepPreviousData,
  });
}

export function useDownloadAuditPdf() {
  return useMutation({
    mutationFn: (filters: AuditLogFilters) => auditApi.downloadAuditPdf(filters),
  });
}

