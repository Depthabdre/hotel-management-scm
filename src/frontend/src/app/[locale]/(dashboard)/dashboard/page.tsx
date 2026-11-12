'use client';

import React from 'react';
import { useAuthStore } from '@/store/auth.store';
import { OwnerDashboard } from '@/components/dashboard/OwnerDashboard';
import { ManagerDashboard } from '@/components/dashboard/ManagerDashboard';
import { FrontDeskDashboard } from '@/components/dashboard/FrontDeskDashboard';
import { HousekeepingDashboard } from '@/components/dashboard/HousekeepingDashboard';
import { AccountantDashboard } from '@/components/dashboard/AccountantDashboard';
import { AdminDashboard } from '@/components/dashboard/AdminDashboard';
import { useDashboardOnboardingTour } from '@/components/guidance/useGuidanceStore';
import { Role } from '@/types/user';

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const userRole: Role = user?.role || 'OWNER';

  // Automatically triggers Global Navigation Sidebar tour on first encounter, or Dashboard tour
  useDashboardOnboardingTour();

  const renderDashboardContent = () => {
    switch (userRole) {
      case 'OWNER':
        return <OwnerDashboard />;
      case 'MANAGER':
        return <ManagerDashboard />;
      case 'FRONT_DESK':
        return <FrontDeskDashboard />;
      case 'HOUSE_KEEPING':
        return <HousekeepingDashboard />;
      case 'ACCOUNTANT':
        return <AccountantDashboard />;
      case 'ADMIN':
        return <AdminDashboard />;
      default:
        return <OwnerDashboard />;
    }
  };

  return (
    <div className="w-full flex flex-col">
      {/* Role-tailored Dashboard Content */}
      {renderDashboardContent()}
    </div>
  );
}