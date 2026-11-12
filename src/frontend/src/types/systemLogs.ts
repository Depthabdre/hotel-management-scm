// frontend/src/types/systemLogs.ts

export interface SystemLogActor {
  id: number;
  name: string;
  role: string;
}

export interface SystemLogItem {
  id: number;
  method: string;
  path: string;
  statusCode: number;
  code: string;
  actor: SystemLogActor | null;
  ip: string;
  userAgent: string;
  createdAt: string;
}

export interface SystemLogsSummaryData {
  total: number;
  counts: {
    unauthorized: number;
    forbidden: number;
    badRequest: number;
    notFound: number;
    serverError: number;
    other: number;
  };
  percentages: {
    unauthorized: number;
    forbidden: number;
    badRequest: number;
    notFound: number;
    serverError: number;
  };
}

export interface SystemLogsSummaryResponse {
  status: 'success';
  data: SystemLogsSummaryData;
}

export interface SystemLogsListQueryParams {
  statusCode?: number;
  page?: number;
  limit?: number;
}

export interface SystemLogsListResponse {
  status: 'success';
  data: SystemLogItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}
