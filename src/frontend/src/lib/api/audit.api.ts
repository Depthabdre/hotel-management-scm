// frontend/src/lib/api/audit.api.ts
import { api } from './axios.instance';
import { AuditLogFilters, AuditLogListResponse } from '@/types/audit';

const BASE_URL = '/api/v1/audit';

export const auditApi = {
  getLogs: async (filters: AuditLogFilters = {}): Promise<AuditLogListResponse> => {
    const { data } = await api.get<AuditLogListResponse>(BASE_URL, { params: filters });
    return data;
  },

  downloadAuditPdf: async (filters: AuditLogFilters = {}): Promise<void> => {
    const { data } = await api.get(`${BASE_URL}/pdf`, {
      params: filters,
      responseType: 'blob',
    });

    const blob = new Blob([data], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'audit-log.pdf';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};

