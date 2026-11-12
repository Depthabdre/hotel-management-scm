'use client';

import React from 'react';
import { useGuidanceStore } from '@/components/guidance/useGuidanceStore';
import { useAuthStore } from '@/store/auth.store';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DashboardGuideTriggerProps {
  className?: string;
  variant?: 'default' | 'compact' | 'outline';
}

export function DashboardGuideTrigger({
  className,
  variant = 'default',
}: DashboardGuideTriggerProps) {
  const t = useTranslations('Guidance');
  const user = useAuthStore((state) => state.user);
  const startTour = useGuidanceStore((state) => state.startTour);

  const handleStartDashboardTour = () => {
    const userId = user?.id ? String(user.id) : 'default';
    startTour('DASHBOARD', userId);
  };

  if (variant === 'compact') {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleStartDashboardTour}
            aria-label={t('guideButton')}
            className={cn(
              'size-9 rounded-full border-border bg-secondary hover:bg-accent text-foreground transition-all active:scale-95 cursor-pointer shadow-2xs',
              className
            )}
          >
            <HelpCircle size={16} strokeWidth={2.2} className="text-foreground transition-colors" />
          </Button>
        </TooltipTrigger>
        <TooltipContent
          side="bottom"
          align="center"
          sideOffset={8}
          className="bg-popover text-popover-foreground border border-border/80 shadow-lg text-xs font-medium px-3 py-1.5 rounded-xl z-50"
        >
          <p>{t('guideTooltip')}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          onClick={handleStartDashboardTour}
          className={cn(
            'h-8 sm:h-9 px-3 sm:px-3.5 rounded-full border-border bg-secondary hover:bg-accent text-foreground text-xs font-medium gap-2 shadow-2xs transition-all duration-150 active:scale-95 cursor-pointer',
            className
          )}
        >
          <HelpCircle size={15} strokeWidth={2.2} className="text-foreground shrink-0 transition-colors" />
          <span className="truncate">{t('guideButton')}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent
        side="bottom"
        align="end"
        sideOffset={8}
        className="bg-popover text-popover-foreground border border-border/80 shadow-lg text-xs font-medium px-3 py-1.5 rounded-xl z-50"
      >
        <p>{t('guideTooltip')}</p>
      </TooltipContent>
    </Tooltip>
  );
}
