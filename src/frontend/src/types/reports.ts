// frontend/src/types/reports.ts

export interface ReportQueryParams {
  from?: string; // YYYY-MM-DD
  to?: string;   // YYYY-MM-DD
  granularity?: 'hour' | 'day' | 'week' | 'month';
  by?: 'hour' | 'day' | 'week' | 'month';
}

export type ReportPdfSection = 'kpis' | 'invoices' | 'staff' | 'trend';

export interface ReportPdfParams {
  from: string; // YYYY-MM-DD
  to: string;   // YYYY-MM-DD
  sections?: ReportPdfSection[];
  by?: 'day' | 'week' | 'month';
}

// Deltas vs preceding window
export interface ReportDeltas {
  occupancyRate?: number | null;
  adr?: number | null;
  revPar?: number | null;
  totalRevenue?: number | null;
}

// 1. Summary (KPIs)
export interface ReportSummaryData {
  from: string;
  to: string;
  nights: number;
  activeRooms: number;
  roomNightsAvailable: number;
  roomNightsSold: number;
  occupancyRate: number;
  adr: string;
  revPar: string;
  roomRevenue: string;
  totalRevenue: string;
  deltas?: ReportDeltas;
}

export interface ReportSummaryResponse {
  status: 'success';
  message?: string;
  data: ReportSummaryData;
}

// 2. Occupancy Series (Line/Area Chart)
export interface ReportOccupancyPoint {
  date: string;
  timestamp?: string;
  label?: string;
  occupied: number;
  available: number;
  totalRooms?: number;
  occupancyRate: number;
}

export interface ReportOccupancyResponse {
  status: 'success';
  message?: string;
  data: ReportOccupancyPoint[];
}

// 3. Revenue Series (Bar Chart)
export interface ReportRevenuePoint {
  date: string;
  timestamp?: string;
  label?: string;
  revenue: string | number;
}

export interface ReportRevenueResponse {
  status: 'success';
  message?: string;
  data: ReportRevenuePoint[];
}

// 4. Staff Performance
export interface StaffPerformanceMember {
  userId: number;
  name: string;
  role: string;
  bookingsCreated: number;
}

export interface HousekeepingPerformance {
  completed: number;
  total: number;
  completionRate: number;
  targetMet?: boolean;
}

export interface ReportStaffPerformanceData {
  byStaff: StaffPerformanceMember[];
  housekeeping: HousekeepingPerformance;
}

export interface ReportStaffPerformanceResponse {
  status: 'success';
  message?: string;
  data: ReportStaffPerformanceData;
}

// 5. Invoice Summary (Pie / Donut Chart)
export interface InvoiceSummaryCounts {
  paid: number;
  partiallyPaid: number;
  unpaid: number;
  void?: number;
}

export interface InvoiceSummaryPercentages {
  paid: number;
  partiallyPaid: number;
  unpaid: number;
}

export interface InvoiceSummaryAmounts {
  paid: string;
  partiallyPaid: string;
  unpaid: string;
}

export interface ReportInvoiceSummaryData {
  from: string;
  to: string;
  totalAmount?: string;
  counts: InvoiceSummaryCounts;
  percentages: InvoiceSummaryPercentages;
  amounts: InvoiceSummaryAmounts;
}

export interface ReportInvoiceSummaryResponse {
  status: 'success';
  message?: string;
  data: ReportInvoiceSummaryData;
}

// ==========================================
// 6. NEW EXTENSIONS (Figma BI Report Suite)
// ==========================================

// 6.1 Reservations by Source
export interface ReservationSourceItem {
  source: 'WALK_IN' | 'WEBSITE' | 'PHONE' | 'OTA' | string;
  label: string;
  count: number;
  percentage: number;
}

export interface ReservationsBySourceData {
  totalBookings: number;
  sources: ReservationSourceItem[];
}

export interface ReservationsBySourceResponse {
  status: 'success';
  message?: string;
  data: ReservationsBySourceData;
}

// 6.2 Staff Status Breakdown (Semi-Donut)
export interface StaffStatusData {
  totalStaff: number;
  active: number;
  activePercentage: number;
  deactivated: number;
  deactivatedPercentage: number;
}

export interface StaffStatusResponse {
  status: 'success';
  message?: string;
  data: StaffStatusData;
}

// 6.3 Housekeeping Completion
export interface HousekeepingCompletionResponse {
  status: 'success';
  message?: string;
  data: HousekeepingPerformance;
}

// 6.4 Room Status Distribution (Donut Chart)
export interface RoomStatusDistributionItem {
  status: 'AVAILABLE' | 'OCCUPIED' | 'CLEANING' | 'MAINTENANCE' | 'OUT_OF_ORDER' | string;
  label: string;
  count: number;
  percentage: number;
  color?: string;
}

export interface RoomStatusDistributionData {
  totalRooms: number;
  breakdown: RoomStatusDistributionItem[];
}

export interface RoomStatusDistributionResponse {
  status: 'success';
  message?: string;
  data: RoomStatusDistributionData;
}

// 6.5 Revenue by Service (Dynamic Multi-Line)
export interface ServiceSeriesMeta {
  key: string;
  name: string;
  color?: string;
}

export interface RevenueByServicePoint {
  date: string;
  label: string;
  total?: number | string;
  [serviceKey: string]: string | number | undefined;
}

export interface RevenueByServiceData {
  services: ServiceSeriesMeta[];
  data: RevenueByServicePoint[];
}

export interface RevenueByServiceResponse {
  status: 'success';
  message?: string;
  data: RevenueByServiceData;
}

// 6.6 RevPAR vs ADR Comparison (Dual Line)
export interface RevParVsAdrPoint {
  date?: string;
  timestamp?: string;
  label: string;
  adr: number | string;
  revPar: number | string;
}

export interface RevParVsAdrResponse {
  status: 'success';
  message?: string;
  data: RevParVsAdrPoint[];
}

// 6.7 Guest Satisfaction Score & Category Breakdown
export interface GuestSatisfactionCategory {
  key: string;
  label: string;
  score: number | null;
  maxScore?: number;
}

export interface GuestSatisfactionData {
  overallScore: number | null;
  maxScore: number;
  totalReviews: number;
  categories: GuestSatisfactionCategory[];
}

export interface GuestSatisfactionResponse {
  status: 'success';
  message?: string;
  data: GuestSatisfactionData;
}

// 6.8 Hotel Health & Operations Status
export type HotelHealthModuleStatus = 'GOOD' | 'ATTENTION' | 'CRITICAL';

export interface HotelHealthModuleItem {
  key: 'rooms' | 'housekeeping' | 'maintenance' | 'staff' | string;
  title: string;
  detail: string;
  status: HotelHealthModuleStatus;
}

export interface HotelHealthData {
  overallGrade: 'EXCELLENT' | 'GOOD' | 'NEEDS_ATTENTION';
  overallLabel: string;
  modules: HotelHealthModuleItem[];
}

export interface HotelHealthResponse {
  status: 'success';
  message?: string;
  data: HotelHealthData;
}
