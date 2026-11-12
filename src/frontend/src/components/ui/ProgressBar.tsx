// frontend/src/components/ui/ProgressBar.tsx
'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useIsFetching, useIsMutating } from '@tanstack/react-query';

export function ProgressBar() {
  const isFetching = useIsFetching();
  const isMutating = useIsMutating();
  const isGlobalLoading = isFetching > 0 || isMutating > 0;

  const [progress, setProgressState] = useState(0);
  const [visible, setVisible] = useState(false);
  
  // Refs to track values synchronously without triggering loops
  const progressRef = useRef(0);
  const trickleRef = useRef<NodeJS.Timeout | null>(null);
  const transitionRef = useRef<NodeJS.Timeout | null>(null);

  const updateProgress = (value: number | ((prev: number) => number)) => {
    setProgressState((prev) => {
      const next = typeof value === 'function' ? value(prev) : value;
      progressRef.current = next;
      return next;
    });
  };

  useEffect(() => {
    let startTimer: NodeJS.Timeout | null = null;

    if (isGlobalLoading) {
      // Clear any pending timers
      if (trickleRef.current) clearInterval(trickleRef.current);
      if (transitionRef.current) clearTimeout(transitionRef.current);

      // Defer state updates to the next macro-task to prevent synchronous cascading renders
      startTimer = setTimeout(() => {
        setVisible(true);
        updateProgress(30);

        // Begin asymptotic trickle towards 90%
        trickleRef.current = setInterval(() => {
          updateProgress((prev) => {
            if (prev >= 90) return 90;
            return prev + (90 - prev) * 0.15;
          });
        }, 350);
      }, 0);

    } else {
      // Clear trickle timer when loading stops
      if (trickleRef.current) {
        clearInterval(trickleRef.current);
        trickleRef.current = null;
      }

      if (progressRef.current > 0) {
        updateProgress(100);

        // Defer exit animations
        transitionRef.current = setTimeout(() => {
          setVisible(false);

          // Reset progress after fade transition completes
          transitionRef.current = setTimeout(() => {
            updateProgress(0);
          }, 300);
        }, 300);
      }
    }

    return () => {
      if (startTimer) clearTimeout(startTimer);
      if (trickleRef.current) clearInterval(trickleRef.current);
      if (transitionRef.current) clearTimeout(transitionRef.current);
    };
  }, [isGlobalLoading]);

  if (!visible) return null;

  return (
    <div 
      className="fixed top-0 left-0 right-0 h-0.75 z-10000 pointer-events-none bg-transparent"
      role="progressbar"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full bg-primary transition-all duration-300 ease-out"
        style={{ 
          width: `${progress}%`,
          boxShadow: '0 0 8px var(--color-primary), 0 0 4px var(--color-primary)' 
        }}
      />
    </div>
  );
}