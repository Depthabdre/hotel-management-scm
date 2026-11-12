import { SystemLogStats } from '@/components/dashboard/SystemLogsPieChart';
import { SystemAlertItem } from '@/components/dashboard/SystemAlertSection';

export type UserRole = 'OWNER' | 'MANAGER' | 'FRONT_DESK' | 'HOUSE_KEEPING' | 'ACCOUNTANT' | 'ADMIN';

export interface ManagerDashboardData {
  role: 'MANAGER' | 'OWNER';
  kpis: {
    totalRevenue: string;
    occupancyRate: number;
    totalBookings: number;
    totalStaff: number;
  };
  widgets: {
    occupancyOverview: {
      occupied: number;
      available: number;
      cleaning: number;
      maintenance: number;
      outOfOrder: number;
    };
    hotelHealth: {
      rooms: number;
      cleaning: number;
      maintenanceIssues: number;
      staff: number;
    };
  };
}

export interface FrontDeskDashboardData {
  role: 'FRONT_DESK';
  kpis: {
    todayCheckIns: number;
    todayCheckOuts: number;
    activeReservations: number;
    roomsAvailable: number;
    partiallyPaid: number;
  };
}

export interface HousekeepingDashboardData {
  role: 'HOUSE_KEEPING';
  kpis: {
    pending: number;
    taskCompleted: number;
    maintenanceIssue: number;
    roomsReady: number;
  };
  widgets: {
    taskSummary: {
      pending: number;
      done: number;
      cleaning: number;
      maintenance: number;
      total: number;
    };
  };
}

export interface RecentPaymentItem {
  id: number;
  guest: string;
  invoice: string;
  amount: string;
  method: 'CASH' | 'CARD_POS' | 'TELEBIRR' | 'BANK_TRANSFER' | 'CHAPA';
  at: string;
}

export interface AccountantDashboardData {
  role: 'ACCOUNTANT';
  kpis: {
    totalRevenue: string;
    partiallyPaidPct: number;
    invoicesIssued: number;
    unbilledFolios: number;
  };
  widgets: {
    invoiceSummary: {
      paid: number;
      partiallyPaid: number;
      unpaid: number;
    };
    recentPayments: RecentPaymentItem[];
  };
}

export interface AdminDashboardData {
  role: 'ADMIN';
  kpis: {
    totalStaff: number;
    totalIncome: string;
    systemErrors: number | null;
  };
  widgets?: {
    systemLogs?: SystemLogStats;
    systemAlerts?: SystemAlertItem[];
  };
}

export type DashboardResponseData =
  | ManagerDashboardData
  | FrontDeskDashboardData
  | HousekeepingDashboardData
  | AccountantDashboardData
  | AdminDashboardData;

export interface DashboardApiResponse {
  status: 'success' | 'error';
  message: string;
  data: DashboardResponseData;
}
