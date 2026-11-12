'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useEffect, useRef, useMemo, useState } from 'react';
import { TourPageKey, TourStep, getTourStepsForPage } from '@/types/guidance';
import { useAuthStore } from '@/store/auth.store';
import { Role } from '@/types/user';

interface GuidanceState {
  // Tour State
  isTourOpen: boolean;
  activePageKey: TourPageKey;
  activeUserId: string;
  currentStepIndex: number;

  // Per-user page visit tracking: userId -> pageKey -> boolean
  seenPagesByUser: Record<string, Record<string, boolean>>;

  // Actions
  startTour: (pageKey: TourPageKey, userId?: string) => void;
  finishTour: () => void;
  skipTour: () => void;
  nextStep: (totalSteps: number) => void;
  prevStep: () => void;
  goToStep: (index: number) => void;
  resetTourForPage: (pageKey: TourPageKey, userId?: string) => void;
  hasUserSeenPage: (userId: string, pageKey: TourPageKey) => boolean;
}

export const useGuidanceStore = create<GuidanceState>()(
  persist(
    (set, get) => ({
      isTourOpen: false,
      activePageKey: 'GLOBAL_NAVIGATION',
      activeUserId: 'default',
      currentStepIndex: 0,

      seenPagesByUser: {},

      startTour: (pageKey: TourPageKey, userId = 'default') => {
        set({
          isTourOpen: true,
          activePageKey: pageKey,
          activeUserId: userId,
          currentStepIndex: 0,
        });
      },

      finishTour: () => {
        const { activePageKey, activeUserId, seenPagesByUser } = get();
        const userMap = seenPagesByUser[activeUserId] || {};
        const updatedUserMap = {
          ...userMap,
          [activePageKey]: true,
          ...(activePageKey === 'GLOBAL_NAVIGATION' ? { DASHBOARD: true } : {}),
        };

        set({
          isTourOpen: false,
          currentStepIndex: 0,
          seenPagesByUser: {
            ...seenPagesByUser,
            [activeUserId]: updatedUserMap,
          },
        });
      },

      skipTour: () => {
        const { activePageKey, activeUserId, seenPagesByUser } = get();
        const userMap = seenPagesByUser[activeUserId] || {};
        const updatedUserMap = {
          ...userMap,
          [activePageKey]: true,
          ...(activePageKey === 'GLOBAL_NAVIGATION' ? { DASHBOARD: true } : {}),
        };

        set({
          isTourOpen: false,
          currentStepIndex: 0,
          seenPagesByUser: {
            ...seenPagesByUser,
            [activeUserId]: updatedUserMap,
          },
        });
      },

      nextStep: (totalSteps: number) => {
        const { currentStepIndex, finishTour } = get();
        if (currentStepIndex >= totalSteps - 1) {
          finishTour();
        } else {
          set({ currentStepIndex: currentStepIndex + 1 });
        }
      },

      prevStep: () => {
        const { currentStepIndex } = get();
        set({ currentStepIndex: Math.max(0, currentStepIndex - 1) });
      },

      goToStep: (index: number) => {
        set({ currentStepIndex: Math.max(0, index) });
      },

      resetTourForPage: (pageKey: TourPageKey, userId = 'default') => {
        const { seenPagesByUser } = get();
        const userMap = seenPagesByUser[userId] || {};

        set({
          isTourOpen: true,
          activePageKey: pageKey,
          activeUserId: userId,
          currentStepIndex: 0,
          seenPagesByUser: {
            ...seenPagesByUser,
            [userId]: {
              ...userMap,
              [pageKey]: false,
            },
          },
        });
      },

      hasUserSeenPage: (userId: string, pageKey: TourPageKey) => {
        const userMap = get().seenPagesByUser[userId];
        return !!(userMap && userMap[pageKey]);
      },
    }),
    {
      name: 'horan_hms_guidance_store_v3',
      partialize: (state) => ({
        seenPagesByUser: state.seenPagesByUser,
      }),
    }
  )
);

/**
 * Universal Hook for any page to detect first-time encounter and auto-trigger tour
 */
export function usePageTour(pageKey: TourPageKey) {
  const user = useAuthStore((state) => state.user);
  const userId = user?.id ? String(user.id) : 'anonymous';
  const role: Role = user?.role || 'OWNER';

  const isTourOpen = useGuidanceStore((s) => s.isTourOpen);
  const activePageKey = useGuidanceStore((s) => s.activePageKey);
  const currentStepIndex = useGuidanceStore((s) => s.currentStepIndex);
  const seenPagesByUser = useGuidanceStore((s) => s.seenPagesByUser);

  const startTourAction = useGuidanceStore((s) => s.startTour);
  const finishTour = useGuidanceStore((s) => s.finishTour);
  const skipTour = useGuidanceStore((s) => s.skipTour);
  const nextStepAction = useGuidanceStore((s) => s.nextStep);
  const prevStep = useGuidanceStore((s) => s.prevStep);
  const goToStep = useGuidanceStore((s) => s.goToStep);
  const resetTourForPage = useGuidanceStore((s) => s.resetTourForPage);

  const [isHydrated, setIsHydrated] = useState(false);
  const attemptedPagesRef = useRef<Record<string, boolean>>({});

  const hasSeen = !!seenPagesByUser[userId]?.[pageKey];

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsHydrated(true);

    if (!user || !user.id || hasSeen || attemptedPagesRef.current[pageKey]) return;

    attemptedPagesRef.current[pageKey] = true;
    const timer = setTimeout(() => {
      const state = useGuidanceStore.getState();
      if (!state.isTourOpen && !state.hasUserSeenPage(userId, pageKey)) {
        state.startTour(pageKey, userId);
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [user, userId, pageKey, hasSeen]);

  const steps = useMemo<TourStep[]>(() => {
    return getTourStepsForPage(activePageKey, role);
  }, [activePageKey, role]);

  const isCurrentPageActive = isTourOpen && activePageKey === pageKey;
  const currentStep = steps[currentStepIndex] || steps[0];
  const totalSteps = steps.length;

  return {
    isOpen: isTourOpen,
    isCurrentPageActive,
    currentStepIndex,
    currentStep,
    steps,
    totalSteps,
    isFirstStep: currentStepIndex === 0,
    isLastStep: currentStepIndex === totalSteps - 1,
    isHydrated,
    activePageKey,
    role,
    userId,
    hasSeenPage: hasSeen,
    startTour: () => startTourAction(pageKey, userId),
    replayTour: () => resetTourForPage(pageKey, userId),
    finishTour,
    skipTour,
    nextStep: () => nextStepAction(totalSteps),
    prevStep,
    goToStep,
  };
}

/**
 * Specialized Hook for Dashboard: triggers Global Navigation tour on first encounter, never chains a second unprompted popup
 */
export function useDashboardOnboardingTour() {
  const user = useAuthStore((state) => state.user);
  const userId = user?.id ? String(user.id) : 'anonymous';
  const seenPagesByUser = useGuidanceStore((s) => s.seenPagesByUser);

  const hasSeenGlobal = !!seenPagesByUser[userId]?.['GLOBAL_NAVIGATION'];

  useEffect(() => {
    if (!user || !user.id || hasSeenGlobal) return;

    const timer = setTimeout(() => {
      const state = useGuidanceStore.getState();
      if (!state.isTourOpen && !state.hasUserSeenPage(userId, 'GLOBAL_NAVIGATION')) {
        state.startTour('GLOBAL_NAVIGATION', userId);
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [user, userId, hasSeenGlobal]);
}

/**
 * Hook for Active Tour rendering in Portal Overlay
 */
export function useActiveTourOverlay() {
  const user = useAuthStore((state) => state.user);
  const role: Role = user?.role || 'OWNER';

  const isTourOpen = useGuidanceStore((s) => s.isTourOpen);
  const activePageKey = useGuidanceStore((s) => s.activePageKey);
  const currentStepIndex = useGuidanceStore((s) => s.currentStepIndex);

  const finishTour = useGuidanceStore((s) => s.finishTour);
  const skipTour = useGuidanceStore((s) => s.skipTour);
  const nextStepAction = useGuidanceStore((s) => s.nextStep);
  const prevStep = useGuidanceStore((s) => s.prevStep);
  const goToStep = useGuidanceStore((s) => s.goToStep);

  const steps = useMemo<TourStep[]>(() => {
    return getTourStepsForPage(activePageKey, role);
  }, [activePageKey, role]);

  const currentStep = steps[currentStepIndex] || steps[0];
  const totalSteps = steps.length;

  return {
    isOpen: isTourOpen,
    activePageKey,
    currentStepIndex,
    currentStep,
    steps,
    totalSteps,
    isFirstStep: currentStepIndex === 0,
    isLastStep: currentStepIndex === totalSteps - 1,
    role,
    finishTour,
    skipTour,
    nextStep: () => nextStepAction(totalSteps),
    prevStep,
    goToStep,
  };
}
