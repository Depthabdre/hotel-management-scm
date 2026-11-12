import { Role } from '@/types/user';
import { DASHBOARD_LINKS } from '@/lib/config/navigation';

export type TourStepPosition = 'top' | 'bottom' | 'left' | 'right' | 'center';

export type TourPageKey =
  | 'DASHBOARD'
  | 'GLOBAL_NAVIGATION'
  | 'ROOMS'
  | 'SEASONAL_PRICING'
  | 'RESERVATIONS'
  | 'CHECKIN'
  | 'HOUSEKEEPING'
  | 'BILLING'
  | 'REPORTS'
  | 'STAFF'
  | 'SETTINGS';

export interface TourStep {
  id: string;
  targetSelector?: string;
  titleKey: string;
  descKey: string;
  roleBadgeKey?: string;
  position?: TourStepPosition;
  isModal?: boolean;
  isSuccess?: boolean;
}

export function getRoomsTourSteps(): TourStep[] {
  return [
    {
      id: 'rooms-welcome',
      titleKey: 'roomsTourWelcomeTitle',
      descKey: 'roomsTourWelcomeDesc',
      isModal: true,
      position: 'center',
    },
    {
      id: 'rooms-stats',
      targetSelector: '[data-tour="rooms-stats"]',
      titleKey: 'roomsTourStatsTitle',
      descKey: 'roomsTourStatsDesc',
      position: 'bottom',
    },
    {
      id: 'rooms-search',
      targetSelector: '[data-tour="rooms-search"]',
      titleKey: 'roomsTourSearchTitle',
      descKey: 'roomsTourSearchDesc',
      position: 'bottom',
    },
    {
      id: 'rooms-filters',
      targetSelector: '[data-tour="rooms-filters"]',
      titleKey: 'roomsTourFiltersTitle',
      descKey: 'roomsTourFiltersDesc',
      position: 'bottom',
    },
    {
      id: 'rooms-add-btn',
      targetSelector: '[data-tour="rooms-add-btn"]',
      titleKey: 'roomsTourAddBtnTitle',
      descKey: 'roomsTourAddBtnDesc',
      position: 'left',
    },
    {
      id: 'rooms-table',
      targetSelector: '[data-tour="rooms-table"]',
      titleKey: 'roomsTourTableTitle',
      descKey: 'roomsTourTableDesc',
      position: 'top',
    },
    {
      id: 'rooms-success',
      titleKey: 'roomsTourCompleteTitle',
      descKey: 'roomsTourCompleteDesc',
      isSuccess: true,
      position: 'center',
    },
  ];
}

export function getSeasonalPricingTourSteps(): TourStep[] {
  return [
    {
      id: 'seasonal-welcome',
      titleKey: 'seasonalTourWelcomeTitle',
      descKey: 'seasonalTourWelcomeDesc',
      isModal: true,
      position: 'center',
    },
    {
      id: 'seasonal-search',
      targetSelector: '[data-tour="seasonal-search"]',
      titleKey: 'seasonalTourSearchTitle',
      descKey: 'seasonalTourSearchDesc',
      position: 'bottom',
    },
    {
      id: 'seasonal-filters',
      targetSelector: '[data-tour="seasonal-filters"]',
      titleKey: 'seasonalTourFiltersTitle',
      descKey: 'seasonalTourFiltersDesc',
      position: 'bottom',
    },
    {
      id: 'seasonal-add-btn',
      targetSelector: '[data-tour="seasonal-add-btn"]',
      titleKey: 'seasonalTourAddBtnTitle',
      descKey: 'seasonalTourAddBtnDesc',
      position: 'left',
    },
    {
      id: 'seasonal-table',
      targetSelector: '[data-tour="seasonal-table"]',
      titleKey: 'seasonalTourTableTitle',
      descKey: 'seasonalTourTableDesc',
      position: 'top',
    },
    {
      id: 'seasonal-success',
      titleKey: 'seasonalTourCompleteTitle',
      descKey: 'seasonalTourCompleteDesc',
      isSuccess: true,
      position: 'center',
    },
  ];
}

export function getReservationsTourSteps(): TourStep[] {
  return [
    {
      id: 'res-welcome',
      titleKey: 'resTourWelcomeTitle',
      descKey: 'resTourWelcomeDesc',
      isModal: true,
      position: 'center',
    },
    {
      id: 'res-stats',
      targetSelector: '[data-tour="reservations-stats"]',
      titleKey: 'resTourStatsTitle',
      descKey: 'resTourStatsDesc',
      position: 'bottom',
    },
    {
      id: 'res-search',
      targetSelector: '[data-tour="reservations-search"]',
      titleKey: 'resTourSearchTitle',
      descKey: 'resTourSearchDesc',
      position: 'bottom',
    },
    {
      id: 'res-filters',
      targetSelector: '[data-tour="reservations-filters"]',
      titleKey: 'resTourFiltersTitle',
      descKey: 'resTourFiltersDesc',
      position: 'bottom',
    },
    {
      id: 'res-add-btn',
      targetSelector: '[data-tour="reservations-add-btn"]',
      titleKey: 'resTourAddBtnTitle',
      descKey: 'resTourAddBtnDesc',
      position: 'left',
    },
    {
      id: 'res-table',
      targetSelector: '[data-tour="reservations-table"]',
      titleKey: 'resTourTableTitle',
      descKey: 'resTourTableDesc',
      position: 'top',
    },
    {
      id: 'res-success',
      titleKey: 'resTourCompleteTitle',
      descKey: 'resTourCompleteDesc',
      isSuccess: true,
      position: 'center',
    },
  ];
}

export function getCheckInTourSteps(): TourStep[] {
  return [
    {
      id: 'checkin-welcome',
      titleKey: 'checkinTourWelcomeTitle',
      descKey: 'checkinTourWelcomeDesc',
      isModal: true,
      position: 'center',
    },
    {
      id: 'checkin-stats',
      targetSelector: '[data-tour="checkin-stats"]',
      titleKey: 'checkinTourStatsTitle',
      descKey: 'checkinTourStatsDesc',
      position: 'bottom',
    },
    {
      id: 'checkin-filters',
      targetSelector: '[data-tour="checkin-filters"]',
      titleKey: 'checkinTourFiltersTitle',
      descKey: 'checkinTourFiltersDesc',
      position: 'bottom',
    },
    {
      id: 'checkin-table',
      targetSelector: '[data-tour="checkin-table"]',
      titleKey: 'checkinTourTableTitle',
      descKey: 'checkinTourTableDesc',
      position: 'top',
    },
    {
      id: 'checkin-success',
      titleKey: 'checkinTourCompleteTitle',
      descKey: 'checkinTourCompleteDesc',
      isSuccess: true,
      position: 'center',
    },
  ];
}

export function getHousekeepingTourSteps(): TourStep[] {
  return [
    {
      id: 'housekeeping-welcome',
      titleKey: 'housekeepingTourWelcomeTitle',
      descKey: 'housekeepingTourWelcomeDesc',
      isModal: true,
      position: 'center',
    },
    {
      id: 'housekeeping-stats',
      targetSelector: '[data-tour="housekeeping-stats"]',
      titleKey: 'housekeepingTourStatsTitle',
      descKey: 'housekeepingTourStatsDesc',
      position: 'bottom',
    },
    {
      id: 'housekeeping-board',
      targetSelector: '[data-tour="housekeeping-board"]',
      titleKey: 'housekeepingTourBoardTitle',
      descKey: 'housekeepingTourBoardDesc',
      position: 'top',
    },
    {
      id: 'housekeeping-success',
      titleKey: 'housekeepingTourCompleteTitle',
      descKey: 'housekeepingTourCompleteDesc',
      isSuccess: true,
      position: 'center',
    },
  ];
}

export function getBillingTourSteps(): TourStep[] {
  return [
    {
      id: 'billing-welcome',
      titleKey: 'billingTourWelcomeTitle',
      descKey: 'billingTourWelcomeDesc',
      isModal: true,
      position: 'center',
    },
    {
      id: 'billing-tabs',
      targetSelector: '[data-tour="billing-tabs"]',
      titleKey: 'billingTourTabsTitle',
      descKey: 'billingTourTabsDesc',
      position: 'bottom',
    },
    {
      id: 'billing-filters',
      targetSelector: '[data-tour="billing-filters"]',
      titleKey: 'billingTourFiltersTitle',
      descKey: 'billingTourFiltersDesc',
      position: 'bottom',
    },
    {
      id: 'billing-table',
      targetSelector: '[data-tour="billing-table"]',
      titleKey: 'billingTourTableTitle',
      descKey: 'billingTourTableDesc',
      position: 'top',
    },
    {
      id: 'billing-success',
      titleKey: 'billingTourCompleteTitle',
      descKey: 'billingTourCompleteDesc',
      isSuccess: true,
      position: 'center',
    },
  ];
}

export function getReportsTourSteps(): TourStep[] {
  return [
    {
      id: 'reports-welcome',
      titleKey: 'reportsTourWelcomeTitle',
      descKey: 'reportsTourWelcomeDesc',
      isModal: true,
      position: 'center',
    },
    {
      id: 'reports-header',
      targetSelector: '[data-tour="reports-header"]',
      titleKey: 'reportsTourHeaderTitle',
      descKey: 'reportsTourHeaderDesc',
      position: 'bottom',
    },
    {
      id: 'reports-kpis',
      targetSelector: '[data-tour="reports-kpis"]',
      titleKey: 'reportsTourKpisTitle',
      descKey: 'reportsTourKpisDesc',
      position: 'bottom',
    },
    {
      id: 'reports-charts',
      targetSelector: '[data-tour="reports-charts"]',
      titleKey: 'reportsTourChartsTitle',
      descKey: 'reportsTourChartsDesc',
      position: 'top',
    },
    {
      id: 'reports-success',
      titleKey: 'reportsTourCompleteTitle',
      descKey: 'reportsTourCompleteDesc',
      isSuccess: true,
      position: 'center',
    },
  ];
}

export function getStaffTourSteps(): TourStep[] {
  return [
    {
      id: 'staff-welcome',
      titleKey: 'staffTourWelcomeTitle',
      descKey: 'staffTourWelcomeDesc',
      isModal: true,
      position: 'center',
    },
    {
      id: 'staff-search',
      targetSelector: '[data-tour="staff-search"]',
      titleKey: 'staffTourSearchTitle',
      descKey: 'staffTourSearchDesc',
      position: 'bottom',
    },
    {
      id: 'staff-filters',
      targetSelector: '[data-tour="staff-filters"]',
      titleKey: 'staffTourFiltersTitle',
      descKey: 'staffTourFiltersDesc',
      position: 'bottom',
    },
    {
      id: 'staff-add-btn',
      targetSelector: '[data-tour="staff-add-btn"]',
      titleKey: 'staffTourAddBtnTitle',
      descKey: 'staffTourAddBtnDesc',
      position: 'left',
    },
    {
      id: 'staff-table',
      targetSelector: '[data-tour="staff-table"]',
      titleKey: 'staffTourTableTitle',
      descKey: 'staffTourTableDesc',
      position: 'top',
    },
    {
      id: 'staff-success',
      titleKey: 'staffTourCompleteTitle',
      descKey: 'staffTourCompleteDesc',
      isSuccess: true,
      position: 'center',
    },
  ];
}

const NAV_TOUR_CONFIG: Record<string, { id: string; targetSelector: string; titleKey: string; descKey: string }> = {
  '/dashboard': {
    id: 'sidebar-link-dashboard',
    targetSelector: '[data-tour="sidebar-link-dashboard"]',
    titleKey: 'sidebarTourDashboardTitle',
    descKey: 'sidebarTourDashboardDesc',
  },
  '/rooms': {
    id: 'sidebar-link-rooms',
    targetSelector: '[data-tour="sidebar-link-rooms"]',
    titleKey: 'sidebarTourRoomsTitle',
    descKey: 'sidebarTourRoomsDesc',
  },
  '/reservations': {
    id: 'sidebar-link-reservations',
    targetSelector: '[data-tour="sidebar-link-reservations"]',
    titleKey: 'sidebarTourReservationsTitle',
    descKey: 'sidebarTourReservationsDesc',
  },
  '/checkin': {
    id: 'sidebar-link-checkin',
    targetSelector: '[data-tour="sidebar-link-checkin"]',
    titleKey: 'sidebarTourCheckinTitle',
    descKey: 'sidebarTourCheckinDesc',
  },
  '/housekeeping': {
    id: 'sidebar-link-housekeeping',
    targetSelector: '[data-tour="sidebar-link-housekeeping"]',
    titleKey: 'sidebarTourHousekeepingTitle',
    descKey: 'sidebarTourHousekeepingDesc',
  },
  '/billing': {
    id: 'sidebar-link-billing',
    targetSelector: '[data-tour="sidebar-link-billing"]',
    titleKey: 'sidebarTourBillingTitle',
    descKey: 'sidebarTourBillingDesc',
  },
  '/reports': {
    id: 'sidebar-link-reports',
    targetSelector: '[data-tour="sidebar-link-reports"]',
    titleKey: 'sidebarTourReportsTitle',
    descKey: 'sidebarTourReportsDesc',
  },
  '/audit': {
    id: 'sidebar-link-audit',
    targetSelector: '[data-tour="sidebar-link-audit"]',
    titleKey: 'sidebarTourAuditTitle',
    descKey: 'sidebarTourAuditDesc',
  },
  '/staff': {
    id: 'sidebar-link-staff',
    targetSelector: '[data-tour="sidebar-link-staff"]',
    titleKey: 'sidebarTourStaffTitle',
    descKey: 'sidebarTourStaffDesc',
  },
  '/seasonal-pricing': {
    id: 'sidebar-link-seasonalPricing',
    targetSelector: '[data-tour="sidebar-link-seasonalPricing"]',
    titleKey: 'sidebarTourSeasonalPricingTitle',
    descKey: 'sidebarTourSeasonalPricingDesc',
  },
  '/settings': {
    id: 'sidebar-link-settings',
    targetSelector: '[data-tour="sidebar-link-settings"]',
    titleKey: 'sidebarTourSettingsTitle',
    descKey: 'sidebarTourSettingsDesc',
  },
};

/**
 * First-Time Navigation Walkthrough: Strictly derived from DASHBOARD_LINKS based on the user's role
 */
export function getNavigationTourSteps(role: Role = 'OWNER'): TourStep[] {
  const steps: TourStep[] = [
    {
      id: 'sidebar-welcome',
      titleKey: 'sidebarTourWelcomeTitle',
      descKey: 'sidebarTourWelcomeDesc',
      isModal: true,
      position: 'center',
    },
  ];

  const visibleLinks = DASHBOARD_LINKS.filter((item) => item.allowedRoles.includes(role));

  for (const link of visibleLinks) {
    const config = NAV_TOUR_CONFIG[link.href];
    if (config) {
      steps.push({
        ...config,
        position: 'right',
      });
    }
  }

  // Top Header Utility Controls
  steps.push({
    id: 'header-search',
    targetSelector: '[data-tour="header-search"]',
    titleKey: 'sidebarTourHeaderSearchTitle',
    descKey: 'sidebarTourHeaderSearchDesc',
    position: 'bottom',
  });

  steps.push({
    id: 'header-notifications',
    targetSelector: '[data-tour="header-notifications"]',
    titleKey: 'sidebarTourHeaderNotificationsTitle',
    descKey: 'sidebarTourHeaderNotificationsDesc',
    position: 'bottom',
  });

  steps.push({
    id: 'header-theme',
    targetSelector: '[data-tour="header-theme"]',
    titleKey: 'sidebarTourHeaderThemeTitle',
    descKey: 'sidebarTourHeaderThemeDesc',
    position: 'bottom',
  });

  steps.push({
    id: 'header-guide-trigger',
    targetSelector: '[data-tour="header-guide-trigger"]',
    titleKey: 'sidebarTourHeaderGuideTitle',
    descKey: 'sidebarTourHeaderGuideDesc',
    position: 'bottom',
  });

  steps.push({
    id: 'sidebar-success',
    titleKey: 'sidebarTourCompleteTitle',
    descKey: 'sidebarTourCompleteDesc',
    isSuccess: true,
    position: 'center',
  });

  return steps;
}

export function getTourStepsForRole(role: Role): TourStep[] {
  switch (role) {
    case 'OWNER':
      return [
        {
          id: 'welcome',
          titleKey: 'ownerWelcomeTitle',
          descKey: 'ownerWelcomeDesc',
          isModal: true,
          position: 'center',
        },
        {
          id: 'kpis',
          targetSelector: '[data-tour="dashboard-kpis"]',
          titleKey: 'ownerKpisTitle',
          descKey: 'ownerKpisDesc',
          position: 'bottom',
        },
        {
          id: 'quick-actions',
          targetSelector: '[data-tour="dashboard-quick-actions"]',
          titleKey: 'ownerQuickActionsTitle',
          descKey: 'ownerQuickActionsDesc',
          position: 'left',
        },
        {
          id: 'analytics',
          targetSelector: '[data-tour="dashboard-analytics"]',
          titleKey: 'ownerAnalyticsTitle',
          descKey: 'ownerAnalyticsDesc',
          position: 'top',
        },
        {
          id: 'operations',
          targetSelector: '[data-tour="dashboard-operations"]',
          titleKey: 'ownerOperationsTitle',
          descKey: 'ownerOperationsDesc',
          position: 'top',
        },
        {
          id: 'success',
          titleKey: 'tourCompleteTitle',
          descKey: 'tourCompleteDesc',
          isSuccess: true,
          position: 'center',
        },
      ];

    case 'MANAGER':
      return [
        {
          id: 'welcome',
          titleKey: 'managerWelcomeTitle',
          descKey: 'managerWelcomeDesc',
          isModal: true,
          position: 'center',
        },
        {
          id: 'kpis',
          targetSelector: '[data-tour="dashboard-kpis"]',
          titleKey: 'managerKpisTitle',
          descKey: 'managerKpisDesc',
          position: 'bottom',
        },
        {
          id: 'quick-actions',
          targetSelector: '[data-tour="dashboard-quick-actions"]',
          titleKey: 'managerQuickActionsTitle',
          descKey: 'managerQuickActionsDesc',
          position: 'left',
        },
        {
          id: 'operations',
          targetSelector: '[data-tour="dashboard-operations"]',
          titleKey: 'managerOperationsTitle',
          descKey: 'managerOperationsDesc',
          position: 'top',
        },
        {
          id: 'success',
          titleKey: 'tourCompleteTitle',
          descKey: 'tourCompleteDesc',
          isSuccess: true,
          position: 'center',
        },
      ];

    case 'FRONT_DESK':
      return [
        {
          id: 'welcome',
          titleKey: 'frontDeskWelcomeTitle',
          descKey: 'frontDeskWelcomeDesc',
          isModal: true,
          position: 'center',
        },
        {
          id: 'kpis',
          targetSelector: '[data-tour="dashboard-kpis"]',
          titleKey: 'frontDeskKpisTitle',
          descKey: 'frontDeskKpisDesc',
          position: 'bottom',
        },
        {
          id: 'arrivals',
          targetSelector: '[data-tour="dashboard-analytics"]',
          titleKey: 'frontDeskArrivalsTitle',
          descKey: 'frontDeskArrivalsDesc',
          position: 'bottom',
        },
        {
          id: 'quick-actions',
          targetSelector: '[data-tour="dashboard-quick-actions"]',
          titleKey: 'frontDeskQuickActionsTitle',
          descKey: 'frontDeskQuickActionsDesc',
          position: 'left',
        },
        {
          id: 'departures',
          targetSelector: '[data-tour="dashboard-operations"]',
          titleKey: 'frontDeskDeparturesTitle',
          descKey: 'frontDeskDeparturesDesc',
          position: 'top',
        },
        {
          id: 'success',
          titleKey: 'tourCompleteTitle',
          descKey: 'tourCompleteDesc',
          isSuccess: true,
          position: 'center',
        },
      ];

    case 'HOUSE_KEEPING':
      return [
        {
          id: 'welcome',
          titleKey: 'housekeepingWelcomeTitle',
          descKey: 'housekeepingWelcomeDesc',
          isModal: true,
          position: 'center',
        },
        {
          id: 'kpis',
          targetSelector: '[data-tour="dashboard-kpis"]',
          titleKey: 'housekeepingKpisTitle',
          descKey: 'housekeepingKpisDesc',
          position: 'bottom',
        },
        {
          id: 'tasks',
          targetSelector: '[data-tour="dashboard-analytics"]',
          titleKey: 'housekeepingTasksTitle',
          descKey: 'housekeepingTasksDesc',
          position: 'bottom',
        },
        {
          id: 'queue',
          targetSelector: '[data-tour="dashboard-operations"]',
          titleKey: 'housekeepingQueueTitle',
          descKey: 'housekeepingQueueDesc',
          position: 'top',
        },
        {
          id: 'success',
          titleKey: 'tourCompleteTitle',
          descKey: 'tourCompleteDesc',
          isSuccess: true,
          position: 'center',
        },
      ];

    case 'ACCOUNTANT':
      return [
        {
          id: 'welcome',
          titleKey: 'accountantWelcomeTitle',
          descKey: 'accountantWelcomeDesc',
          isModal: true,
          position: 'center',
        },
        {
          id: 'kpis',
          targetSelector: '[data-tour="dashboard-kpis"]',
          titleKey: 'accountantKpisTitle',
          descKey: 'accountantKpisDesc',
          position: 'bottom',
        },
        {
          id: 'invoices',
          targetSelector: '[data-tour="dashboard-analytics"]',
          titleKey: 'accountantInvoicesTitle',
          descKey: 'accountantInvoicesDesc',
          position: 'bottom',
        },
        {
          id: 'quick-actions',
          targetSelector: '[data-tour="dashboard-quick-actions"]',
          titleKey: 'accountantQuickActionsTitle',
          descKey: 'accountantQuickActionsDesc',
          position: 'left',
        },
        {
          id: 'payments',
          targetSelector: '[data-tour="dashboard-operations"]',
          titleKey: 'accountantPaymentsTitle',
          descKey: 'accountantPaymentsDesc',
          position: 'top',
        },
        {
          id: 'success',
          titleKey: 'tourCompleteTitle',
          descKey: 'tourCompleteDesc',
          isSuccess: true,
          position: 'center',
        },
      ];

    case 'ADMIN':
      return [
        {
          id: 'welcome',
          titleKey: 'adminWelcomeTitle',
          descKey: 'adminWelcomeDesc',
          isModal: true,
          position: 'center',
        },
        {
          id: 'kpis',
          targetSelector: '[data-tour="dashboard-kpis"]',
          titleKey: 'adminKpisTitle',
          descKey: 'adminKpisDesc',
          position: 'bottom',
        },
        {
          id: 'logs',
          targetSelector: '[data-tour="dashboard-analytics"]',
          titleKey: 'adminLogsTitle',
          descKey: 'adminLogsDesc',
          position: 'bottom',
        },
        {
          id: 'alerts',
          targetSelector: '[data-tour="dashboard-operations"]',
          titleKey: 'adminAlertsTitle',
          descKey: 'adminAlertsDesc',
          position: 'top',
        },
        {
          id: 'success',
          titleKey: 'tourCompleteTitle',
          descKey: 'tourCompleteDesc',
          isSuccess: true,
          position: 'center',
        },
      ];

    default:
      return [
        {
          id: 'welcome',
          titleKey: 'ownerWelcomeTitle',
          descKey: 'ownerWelcomeDesc',
          isModal: true,
          position: 'center',
        },
        {
          id: 'kpis',
          targetSelector: '[data-tour="dashboard-kpis"]',
          titleKey: 'ownerKpisTitle',
          descKey: 'ownerKpisDesc',
          position: 'bottom',
        },
        {
          id: 'quick-actions',
          targetSelector: '[data-tour="dashboard-quick-actions"]',
          titleKey: 'ownerQuickActionsTitle',
          descKey: 'ownerQuickActionsDesc',
          position: 'left',
        },
        {
          id: 'success',
          titleKey: 'tourCompleteTitle',
          descKey: 'tourCompleteDesc',
          isSuccess: true,
          position: 'center',
        },
      ];
  }
}

export function getTourStepsForPage(pageKey: TourPageKey, role: Role = 'OWNER'): TourStep[] {
  switch (pageKey) {
    case 'GLOBAL_NAVIGATION':
      return getNavigationTourSteps(role);
    case 'DASHBOARD':
      return getTourStepsForRole(role);
    case 'ROOMS':
      return getRoomsTourSteps();
    case 'SEASONAL_PRICING':
      return getSeasonalPricingTourSteps();
    case 'RESERVATIONS':
      return getReservationsTourSteps();
    case 'CHECKIN':
      return getCheckInTourSteps();
    case 'HOUSEKEEPING':
      return getHousekeepingTourSteps();
    case 'BILLING':
      return getBillingTourSteps();
    case 'REPORTS':
      return getReportsTourSteps();
    case 'STAFF':
      return getStaffTourSteps();
    case 'SETTINGS':
      return getNavigationTourSteps(role);
    default:
      return getTourStepsForRole(role);
  }
}
