// frontend/src/lib/api/reports.api.ts
import { api } from './axios.instance';
import {
  ReportQueryParams,
  ReportPdfParams,
  ReportSummaryResponse,
  ReportOccupancyResponse,
  ReportRevenueResponse,
  ReportStaffPerformanceResponse,
  ReportInvoiceSummaryResponse,
  ReservationsBySourceResponse,
  StaffStatusResponse,
  HousekeepingCompletionResponse,
  RoomStatusDistributionResponse,
  RevenueByServiceResponse,
  RevParVsAdrResponse,
  GuestSatisfactionResponse,
} from '@/types/reports';

const BASE_URL = '/api/v1/reports';

export const reportsApi = {
  // 1. Summary (Executive KPIs & Period-over-Period Deltas)
  getSummary: async (params: ReportQueryParams): Promise<ReportSummaryResponse> => {
    const { data } = await api.get<ReportSummaryResponse>(`${BASE_URL}/summary`, { params });
    return data;
  },

  // 2. Occupancy Rate Series
  getOccupancy: async (params: ReportQueryParams): Promise<ReportOccupancyResponse> => {
    const queryParams = {
      from: params.from,
      to: params.to,
      by: params.by || params.granularity || 'day',
    };
    const { data } = await api.get<ReportOccupancyResponse>(`${BASE_URL}/occupancy`, {
      params: queryParams,
    });
    return data;
  },

  // 3. Revenue Performance Series
  getRevenue: async (params: ReportQueryParams): Promise<ReportRevenueResponse> => {
    const queryParams = {
      from: params.from,
      to: params.to,
      by: params.by || params.granularity || 'day',
    };
    const { data } = await api.get<ReportRevenueResponse>(`${BASE_URL}/revenue`, {
      params: queryParams,
    });
    return data;
  },

  // 4. Staff Performance & Housekeeping Summary
  getStaffPerformance: async (params: ReportQueryParams): Promise<ReportStaffPerformanceResponse> => {
    const { data } = await api.get<ReportStaffPerformanceResponse>(
      `${BASE_URL}/staff-performance`,
      { params }
    );
    return data;
  },

  // 5. Invoice Status Summary (Donut & Breakdown)
  getInvoiceSummary: async (params: ReportQueryParams): Promise<ReportInvoiceSummaryResponse> => {
    const { data } = await api.get<ReportInvoiceSummaryResponse>(
      `${BASE_URL}/invoice-summary`,
      { params }
    );
    return data;
  },

  // 6. Reservations by Source (WALK_IN, ONLINE, PHONE)
  getReservationsBySource: async (params: ReportQueryParams): Promise<ReservationsBySourceResponse> => {
    const { data } = await api.get<ReservationsBySourceResponse>(
      `${BASE_URL}/reservations-by-source`,
      { params }
    );
    return data;
  },

  // 7. Staff Status Breakdown (Active vs Deactivated)
  getStaffStatus: async (): Promise<StaffStatusResponse> => {
    const { data } = await api.get<StaffStatusResponse>(`${BASE_URL}/staff-status`);
    return data;
  },

  // 8. Housekeeping Completion (Radial Gauge & Target Met)
  getHousekeepingCompletion: async (params: ReportQueryParams): Promise<HousekeepingCompletionResponse> => {
    const { data } = await api.get<HousekeepingCompletionResponse>(
      `${BASE_URL}/housekeeping-completion`,
      { params }
    );
    return data;
  },

  // 9. Room Status Distribution (Active Rooms Donut Breakdown)
  getRoomStatusDistribution: async (): Promise<RoomStatusDistributionResponse> => {
    const { data } = await api.get<RoomStatusDistributionResponse>(
      `${BASE_URL}/room-status-distribution`
    );
    return data;
  },

  // 10. Revenue by Service (5 Folio Categories over Time)
  getRevenueByService: async (params: ReportQueryParams): Promise<RevenueByServiceResponse> => {
    const queryParams = {
      from: params.from,
      to: params.to,
      by: params.by || params.granularity || 'day',
    };
    const { data } = await api.get<RevenueByServiceResponse>(
      `${BASE_URL}/revenue-by-service`,
      { params: queryParams }
    );
    return data;
  },

  // 11. RevPAR vs ADR Comparison (Dual Metric Time Series)
  getRevParVsAdr: async (params: ReportQueryParams): Promise<RevParVsAdrResponse> => {
    const queryParams = {
      from: params.from,
      to: params.to,
      by: params.by || params.granularity || 'day',
    };
    const { data } = await api.get<RevParVsAdrResponse>(`${BASE_URL}/revpar-vs-adr`, {
      params: queryParams,
    });
    return data;
  },

  // 12. Guest Satisfaction Score & Category Breakdown
  getGuestSatisfaction: async (params: ReportQueryParams): Promise<GuestSatisfactionResponse> => {
    const { data } = await api.get<GuestSatisfactionResponse>(
      `${BASE_URL}/guest-satisfaction`,
      { params }
    );
    return data;
  },

  // 13. Download Performance Report as PDF
  downloadReportPdf: async (params: ReportPdfParams): Promise<void> => {
    const queryParams: Record<string, string | undefined> = {
      from: params.from,
      to: params.to,
      by: params.by || 'month',
    };
    if (params.sections && params.sections.length > 0) {
      queryParams.sections = params.sections.join(',');
    }

    const { data } = await api.get(`${BASE_URL}/pdf`, {
      params: queryParams,
      responseType: 'blob',
    });

    const blob = new Blob([data], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `report-${params.from}-to-${params.to}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
