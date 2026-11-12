'use client';

import { useGuidanceStore } from '@/components/guidance/useGuidanceStore';
import { useAuthStore } from '@/store/auth.store';

export function useDashboardTour() {
  const user = useAuthStore((state) => state.user);
  const startTour = useGuidanceStore((state) => state.startTour);

  return {
    startTour: () => startTour('DASHBOARD', user?.id ? String(user.id) : 'default'),
  };
}
