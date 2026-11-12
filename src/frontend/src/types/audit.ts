// frontend/src/types/audit.ts

export type AuditAction = 'CREATE' | 'UPDATE' | 'STATUS_CHANGE' | 'DELETE';

export type AuditEntity =
  | 'Reservation'
  | 'Room'
  | 'SeasonalPrice'
  | 'Guest'
  | 'Invoice'
  | 'Payment'
  | 'User'
  | 'HouseKeepingTask';

export interface AuditLogUser {
  id: number;
  role: string;
  firstName: string;
  lastName: string;
}

export interface AuditLogEntry {
  id: number;
  userId: number | null;
  action: AuditAction;
  entity: AuditEntity;
  entityId: number | null;
  summary: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  createdAt: string;
  user: AuditLogUser | null;
}

export type AuditLog = AuditLogEntry;

export interface AuditLogFilters {
  userId?: number;
  entity?: string;
  entityId?: number;
  action?: string;
  search?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface AuditLogListResponse {
  status: 'success';
  message: string;
  data: AuditLogEntry[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}
