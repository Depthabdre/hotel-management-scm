// frontend/src/hooks/reports/useReports.ts
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { reportsApi } from '@/lib/api/reports.api';
import { ReportPdfParams, ReportQueryParams } from '@/types/reports';

export const reportsKeys = {
  all: ['reports'] as const,
  summary: (params: ReportQueryParams) => [...reportsKeys.all, 'summary', params] as const,
  occupancy: (params: ReportQueryParams) => [...reportsKeys.all, 'occupancy', params] as const,
  revenue: (params: ReportQueryParams) => [...reportsKeys.all, 'revenue', params] as const,
  staffPerformance: (params: ReportQueryParams) => [...reportsKeys.all, 'staffPerformance', params] as const,
  invoiceSummary: (params: ReportQueryParams) => [...reportsKeys.all, 'invoiceSummary', params] as const,
  reservationsBySource: (params: ReportQueryParams) => [...reportsKeys.all, 'reservationsBySource', params] as const,
  staffStatus: () => [...reportsKeys.all, 'staffStatus'] as const,
  housekeepingCompletion: (params: ReportQueryParams) => [...reportsKeys.all, 'housekeepingCompletion', params] as const,
  roomStatusDistribution: () => [...reportsKeys.all, 'roomStatusDistribution'] as const,
  revenueByService: (params: ReportQueryParams) => [...reportsKeys.all, 'revenueByService', params] as const,
  revParVsAdr: (params: ReportQueryParams) => [...reportsKeys.all, 'revParVsAdr', params] as const,
  guestSatisfaction: (params: ReportQueryParams) => [...reportsKeys.all, 'guestSatisfaction', params] as const,
};

// 1. Summary (Executive KPIs)
export function useReportSummaryQuery(params: ReportQueryParams = {}, enabled = true) {
  return useQuery({
    queryKey: reportsKeys.summary(params),
    queryFn: () => reportsApi.getSummary(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });
}

// 2. Occupancy Rate Series
export function useReportOccupancyQuery(params: ReportQueryParams = {}, enabled = true) {
  return useQuery({
    queryKey: reportsKeys.occupancy(params),
    queryFn: () => reportsApi.getOccupancy(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });
}

// 3. Revenue Performance Series
export function useReportRevenueQuery(params: ReportQueryParams = {}, enabled = true) {
  return useQuery({
    queryKey: reportsKeys.revenue(params),
    queryFn: () => reportsApi.getRevenue(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });
}

// 4. Staff Performance
export function useReportStaffPerformanceQuery(params: ReportQueryParams = {}, enabled = true) {
  return useQuery({
    queryKey: reportsKeys.staffPerformance(params),
    queryFn: () => reportsApi.getStaffPerformance(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });
}

// 5. Invoice Summary
export function useReportInvoiceSummaryQuery(params: ReportQueryParams = {}, enabled = true) {
  return useQuery({
    queryKey: reportsKeys.invoiceSummary(params),
    queryFn: () => reportsApi.getInvoiceSummary(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });
}

// 6. Reservations by Source
export function useReportReservationsBySourceQuery(params: ReportQueryParams = {}, enabled = true) {
  return useQuery({
    queryKey: reportsKeys.reservationsBySource(params),
    queryFn: () => reportsApi.getReservationsBySource(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });
}

// 7. Staff Status Breakdown (Semi-Donut)
export function useReportStaffStatusQuery(enabled = true) {
  return useQuery({
    queryKey: reportsKeys.staffStatus(),
    queryFn: () => reportsApi.getStaffStatus(),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });
}

// 8. Housekeeping Completion (Radial Gauge)
export function useReportHousekeepingCompletionQuery(params: ReportQueryParams = {}, enabled = true) {
  return useQuery({
    queryKey: reportsKeys.housekeepingCompletion(params),
    queryFn: () => reportsApi.getHousekeepingCompletion(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });
}

// 9. Room Status Distribution (Donut)
export function useReportRoomStatusDistributionQuery(enabled = true) {
  return useQuery({
    queryKey: reportsKeys.roomStatusDistribution(),
    queryFn: () => reportsApi.getRoomStatusDistribution(),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });
}

// 10. Revenue by Service (Dynamic Multi-Line)
export function useReportRevenueByServiceQuery(params: ReportQueryParams = {}, enabled = true) {
  return useQuery({
    queryKey: reportsKeys.revenueByService(params),
    queryFn: () => reportsApi.getRevenueByService(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });
}

// 11. RevPAR vs ADR (Comparison Dual Line)
export function useReportRevParVsAdrQuery(params: ReportQueryParams = {}, enabled = true) {
  return useQuery({
    queryKey: reportsKeys.revParVsAdr(params),
    queryFn: () => reportsApi.getRevParVsAdr(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });
}

// 12. Guest Satisfaction Score & Breakdown
export function useReportGuestSatisfactionQuery(params: ReportQueryParams = {}, enabled = true) {
  return useQuery({
    queryKey: reportsKeys.guestSatisfaction(params),
    queryFn: () => reportsApi.getGuestSatisfaction(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });
}

// 13. Download PDF Mutation
export function useDownloadReportPdf() {
  return useMutation({
    mutationFn: (params: ReportPdfParams) => reportsApi.downloadReportPdf(params),
  });
}
