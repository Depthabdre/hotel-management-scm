'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import Image from 'next/image';
import { useActiveTourOverlay } from '@/components/guidance/useGuidanceStore';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  X,
  ChevronRight,
  ChevronLeft,
  Check,
} from 'lucide-react';
import { createPortal } from 'react-dom';

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
  bottom: number;
  right: number;
}

interface SpotlightBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
}

const getSpotlightBounds = (rect: TargetRect | null): SpotlightBounds | null => {
  if (!rect) return null;
  const padding = 6;
  const windowWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const windowHeight = typeof window !== 'undefined' ? window.innerHeight : 800;

  const rawX = rect.left - padding;
  const rawY = rect.top - padding;
  const rawW = rect.width + padding * 2;
  const rawH = rect.height + padding * 2;

  const x = Math.max(4, Math.min(rawX, windowWidth - 24));
  const y = Math.max(4, Math.min(rawY, windowHeight - 24));
  const width = Math.max(20, Math.min(rawW, windowWidth - x - 4));
  const height = Math.max(20, Math.min(rawH, windowHeight - y - 4));
  const rx = Math.min(16, Math.max(8, Math.min(width, height) / 4));

  return { x, y, width, height, rx };
};

export function DashboardGuidanceTour() {
  const t = useTranslations('Guidance');

  const {
    isOpen,
    activePageKey,
    currentStepIndex,
    currentStep,
    steps,
    totalSteps,
    isFirstStep,
    isLastStep,
    finishTour,
    skipTour,
    nextStep,
    prevStep,
    goToStep,
    role,
  } = useActiveTourOverlay();

  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [mounted, setMounted] = useState(false);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const dotsContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  // Auto-scroll the active dot into view inside the compact dots viewport
  useEffect(() => {
    if (!isOpen || !dotsContainerRef.current) return;
    const activeDot = dotsContainerRef.current.querySelector<HTMLElement>('[data-active-dot="true"]');
    if (activeDot) {
      activeDot.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [isOpen, currentStepIndex]);

  const targetSelector = currentStep?.targetSelector;

  // Update target rect with sub-pixel equality check to avoid redundant re-renders
  const updateTargetRect = useCallback(() => {
    if (!isOpen || !targetSelector) {
      setTargetRect((prev) => (prev ? null : prev));
      return;
    }

    const targetEl = document.querySelector(targetSelector);
    if (targetEl) {
      const rect = targetEl.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        setTargetRect((prev) => (prev ? null : prev));
        return;
      }

      setTargetRect((prev) => {
        if (
          prev &&
          Math.abs(prev.top - rect.top) < 0.5 &&
          Math.abs(prev.left - rect.left) < 0.5 &&
          Math.abs(prev.width - rect.width) < 0.5 &&
          Math.abs(prev.height - rect.height) < 0.5
        ) {
          return prev;
        }
        return {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          bottom: rect.bottom,
          right: rect.right,
        };
      });
    } else {
      setTargetRect((prev) => (prev ? null : prev));
    }
  }, [isOpen, targetSelector]);

  // Smooth scroll and continuous stabilization tracking loop during step transitions
  useEffect(() => {
    if (!isOpen || !targetSelector) return;

    const targetEl = document.querySelector(targetSelector);
    if (targetEl) {
      targetEl.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'nearest',
      });
    }

    // High-precision tracking loop while smooth scroll settles (~650ms)
    const startTime = performance.now();
    let frameId: number;

    const stabilize = (now: number) => {
      updateTargetRect();
      if (now - startTime < 650) {
        frameId = requestAnimationFrame(stabilize);
      }
    };

    frameId = requestAnimationFrame(stabilize);

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [isOpen, currentStepIndex, targetSelector, updateTargetRect]);

  // Capture-phase scroll listener, window resize, and ResizeObserver on container
  useEffect(() => {
    if (!isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTargetRect((prev) => (prev ? null : prev));
      return;
    }

    updateTargetRect();

    let animFrameId: number;
    const handleScrollOrResize = () => {
      cancelAnimationFrame(animFrameId);
      animFrameId = requestAnimationFrame(() => {
        updateTargetRect();
      });
    };

    // Capture phase intercepts scrolling within <main> and subcontainers
    window.addEventListener('scroll', handleScrollOrResize, { capture: true, passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    window.addEventListener('scrollend', handleScrollOrResize, { capture: true, passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        handleScrollOrResize();
      });

      if (targetSelector) {
        const targetEl = document.querySelector(targetSelector);
        if (targetEl) resizeObserver.observe(targetEl);
      }

      const mainEl = document.querySelector('main');
      if (mainEl) resizeObserver.observe(mainEl);
    }

    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('scroll', handleScrollOrResize, { capture: true });
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scrollend', handleScrollOrResize, { capture: true });
      resizeObserver?.disconnect();
    };
  }, [isOpen, currentStepIndex, targetSelector, updateTargetRect]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        skipTour();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        nextStep();
      } else if (e.key === 'ArrowLeft') {
        prevStep();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, nextStep, prevStep, skipTour]);

  if (!mounted || !isOpen || !currentStep) return null;

  const spotlightBounds = getSpotlightBounds(targetRect);
  const isModalOrSuccess = currentStep.isModal || currentStep.isSuccess || !spotlightBounds;

  // Calculate Popover Position relative to target
  const getTooltipStyle = (): React.CSSProperties => {
    if (isModalOrSuccess || !spotlightBounds) {
      return {};
    }

    const padding = 12;
    const tooltipWidth = 360;
    const tooltipHeight = 220;
    const windowWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const windowHeight = typeof window !== 'undefined' ? window.innerHeight : 800;

    const preferredPosition = currentStep.position || 'bottom';
    let top = 0;
    let left = 0;

    // Mobile fallback (screen width < 640px)
    if (windowWidth < 640) {
      return {
        position: 'fixed',
        bottom: '20px',
        left: '12px',
        right: '12px',
        maxWidth: 'calc(100vw - 24px)',
        zIndex: 50,
      };
    }

    const { x, y, width, height } = spotlightBounds;

    switch (preferredPosition) {
      case 'bottom':
        top = y + height + padding;
        left = x + width / 2 - tooltipWidth / 2;
        break;
      case 'top':
        top = y - tooltipHeight - padding;
        left = x + width / 2 - tooltipWidth / 2;
        break;
      case 'left':
        top = y + height / 2 - tooltipHeight / 2;
        left = x - tooltipWidth - padding;
        break;
      case 'right':
        top = y + height / 2 - tooltipHeight / 2;
        left = x + width + padding;
        break;
      default:
        top = y + height + padding;
        left = x + width / 2 - tooltipWidth / 2;
    }

    // Viewport collision bounds clamp
    if (left < padding) left = padding;
    if (left + tooltipWidth > windowWidth - padding) {
      left = windowWidth - tooltipWidth - padding;
    }

    if (top < padding) top = padding;
    if (top + tooltipHeight > windowHeight - padding) {
      top = Math.max(padding, windowHeight - tooltipHeight - padding);
    }

    return {
      position: 'fixed',
      top: `${top}px`,
      left: `${left}px`,
      width: `${tooltipWidth}px`,
      zIndex: 50,
    };
  };

  const getBadgeLabel = () => {
    if (activePageKey === 'GLOBAL_NAVIGATION') return '';
    if (activePageKey === 'DASHBOARD') return role.replace('_', ' ');
    return activePageKey.replace('_', ' ');
  };

  const tourPortal = (
    <div className="fixed inset-0 z-50 pointer-events-auto font-sans">
      {/* SVG Spotlight Mask Cutout */}
      {spotlightBounds && !isModalOrSuccess ? (
        <svg
          className="fixed inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 40 }}
        >
          <defs>
            <mask id="guidance-spotlight-mask">
              {/* White background reveals the dark backdrop */}
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              {/* Black cutout reveals the targeted UI element */}
              <rect
                x={spotlightBounds.x}
                y={spotlightBounds.y}
                width={spotlightBounds.width}
                height={spotlightBounds.height}
                rx={spotlightBounds.rx}
                ry={spotlightBounds.rx}
                fill="black"
                className="transition-all duration-300 ease-out"
              />
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="rgba(0, 0, 0, 0.65)"
            mask="url(#guidance-spotlight-mask)"
            className="pointer-events-auto cursor-pointer"
            onClick={skipTour}
          />
        </svg>
      ) : (
        /* Full Backdrop for Modal & Success Steps */
        <div
          className="fixed inset-0 bg-black/65 backdrop-blur-xs transition-opacity duration-300"
          onClick={skipTour}
        />
      )}

      {/* Target Focus Border (100% matched coordinates with SVG cutout) */}
      {spotlightBounds && !isModalOrSuccess && (
        <div
          className="fixed pointer-events-none border-2 border-primary ring-2 ring-primary/25 shadow-lg transition-all duration-300 ease-out"
          style={{
            top: `${spotlightBounds.y}px`,
            left: `${spotlightBounds.x}px`,
            width: `${spotlightBounds.width}px`,
            height: `${spotlightBounds.height}px`,
            borderRadius: `${spotlightBounds.rx}px`,
            zIndex: 45,
          }}
        />
      )}

      {/* Center Modals (Welcome Step 0 & Success Step Last) */}
      {isModalOrSuccess ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            ref={tooltipRef}
            className="w-full max-w-md bg-card border border-border text-foreground rounded-3xl p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-200 relative overflow-hidden"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={skipTour}
              aria-label="Close guide"
              className="absolute top-4 right-4 size-8 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>

            {currentStep.isSuccess ? (
              /* Success / Completed Screen with HD Image */
              <div className="flex flex-col items-center text-center space-y-4 py-1">
                <div className="w-full h-44 sm:h-52 relative flex items-center justify-center shrink-0">
                  <Image
                    src="/HD/image (3).png"
                    alt="Success Illustration"
                    fill
                    className="object-contain"
                    priority
                  />
                </div>
                <div className="space-y-1.5 px-2">
                  <h3 className="text-lg sm:text-xl font-bold tracking-tight text-foreground font-poppins">
                    {t(currentStep.titleKey as Parameters<typeof t>[0])}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-sm font-poppins">
                    {t(currentStep.descKey as Parameters<typeof t>[0])}
                  </p>
                </div>
                <div className="pt-2 w-full">
                  <Button
                    onClick={finishTour}
                    className="w-full h-11 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-xs sm:text-sm shadow-xs transition-all active:scale-[0.98] cursor-pointer"
                  >
                    {t('getStarted')}
                  </Button>
                </div>
              </div>
            ) : (
              /* Welcome Screen (Step 0) */
              <div className="flex flex-col items-center text-center space-y-4 py-2">
                <div className="space-y-2">
                  <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-poppins">
                    {t(currentStep.titleKey as Parameters<typeof t>[0])}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-sm font-poppins">
                    {t(currentStep.descKey as Parameters<typeof t>[0])}
                  </p>
                </div>

                <div className="flex items-center gap-3 w-full pt-3">
                  <Button
                    variant="outline"
                    onClick={skipTour}
                    className="flex-1 h-10 rounded-full border-border text-xs sm:text-sm font-medium hover:bg-secondary transition-colors cursor-pointer"
                  >
                    {t('skip')}
                  </Button>
                  <Button
                    onClick={nextStep}
                    className="flex-1 h-10 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-xs sm:text-sm shadow-xs transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <span>{t('startTour')}</span>
                    <ChevronRight size={16} className="ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Spotlight Popover Tooltip Card */
        <div
          ref={tooltipRef}
          style={getTooltipStyle()}
          className="z-50 bg-card/95 backdrop-blur-md border border-border text-foreground rounded-2xl p-5 shadow-2xl animate-in zoom-in-95 duration-150 flex flex-col space-y-3"
        >
          {/* Card Top: Step Counter & Close */}
          <div className="flex items-center justify-between pb-0.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-secondary text-foreground text-[11px] font-semibold font-mono">
                {t('stepOf', { current: currentStepIndex, total: totalSteps - 2 })}
              </span>
              {getBadgeLabel() ? (
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                  {getBadgeLabel()}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={skipTour}
              aria-label="Close tour"
              className="size-7 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>

          {/* Card Body: Title & Description */}
          <div className="space-y-1">
            <h4 className="text-xs sm:text-sm font-bold text-foreground tracking-tight font-poppins">
              {t(currentStep.titleKey as Parameters<typeof t>[0])}
            </h4>
            <p className="text-xs text-muted-foreground leading-relaxed font-poppins">
              {t(currentStep.descKey as Parameters<typeof t>[0])}
            </p>
          </div>

          {/* Card Footer: Single-Row with Auto-Scrolling Step Dots & Navigation Actions */}
          <div className="flex items-center justify-between pt-1 border-t border-border/50 gap-2">
            {/* Auto-Scrolling Dots Viewport */}
            <div
              ref={dotsContainerRef}
              className="max-w-[110px] xs:max-w-[130px] sm:max-w-[145px] overflow-x-auto no-scrollbar scroll-smooth flex items-center gap-1.5 py-1 shrink-0"
            >
              {steps
                .filter((s) => !s.isModal && !s.isSuccess)
                .map((stepItem, idx) => {
                  const stepIndexInArray = steps.findIndex((s) => s.id === stepItem.id);
                  const isActive = stepIndexInArray === currentStepIndex;
                  const isCompleted = stepIndexInArray < currentStepIndex;
                  return (
                    <button
                      key={stepItem.id}
                      type="button"
                      data-active-dot={isActive ? 'true' : 'false'}
                      onClick={() => goToStep(stepIndexInArray)}
                      aria-label={`Go to step ${idx + 1}`}
                      className={`h-2 rounded-full transition-all duration-200 cursor-pointer focus:outline-hidden shrink-0 ${
                        isActive
                          ? 'w-5 bg-primary shadow-xs'
                          : isCompleted
                          ? 'w-2 bg-primary/50 dark:bg-primary/75 hover:bg-primary/70 dark:hover:bg-primary'
                          : 'w-2 bg-neutral-300 dark:bg-neutral-400 hover:bg-neutral-400 dark:hover:bg-neutral-300'
                      }`}
                    />
                  );
                })}
            </div>

            {/* Navigation Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {!isFirstStep && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={prevStep}
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground rounded-full cursor-pointer"
                >
                  <ChevronLeft size={14} className="mr-0.5" />
                  <span>{t('back')}</span>
                </Button>
              )}

              {(() => {
                const isLastInteractiveStep =
                  isLastStep || currentStepIndex >= totalSteps - 2 || !!steps[currentStepIndex + 1]?.isSuccess;

                return (
                  <Button
                    size="sm"
                    onClick={nextStep}
                    className="h-7 px-3.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-xs shadow-2xs transition-all active:scale-95 cursor-pointer shrink-0"
                  >
                    <span>{isLastInteractiveStep ? t('finish') : t('next')}</span>
                    {isLastInteractiveStep ? (
                      <Check size={13} className="ml-1 shrink-0" strokeWidth={2.5} />
                    ) : (
                      <ChevronRight size={13} className="ml-0.5 shrink-0" />
                    )}
                  </Button>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return createPortal(tourPortal, document.body);
}
