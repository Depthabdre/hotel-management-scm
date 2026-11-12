'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Activity } from 'lucide-react';
import { AuditLog } from '@/types/audit';
import { cn } from '@/lib/utils';
import { useTranslations, useLocale } from 'next-intl';
import { formatRole, formatRelativeTime } from '@/lib/i18n/formatters';

export interface SystemActivitySectionProps {
  logs?: AuditLog[];
  isLoading?: boolean;
  className?: string;
}

interface SmartActivityTitleProps {
  title: string;
  maxLength?: number;
}

function SmartActivityTitle({ title, maxLength = 22 }: SmartActivityTitleProps) {
  const isTruncated = title.length > maxLength;

  if (!isTruncated) {
    return (
      <span className="text-xs font-medium text-[#171717] dark:text-foreground truncate max-w-[150px] sm:max-w-[170px]">
        {title}
      </span>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="text-xs font-medium text-[#171717] dark:text-foreground truncate max-w-[150px] sm:max-w-[170px]">
          {title}
        </span>
      </TooltipTrigger>
      <TooltipContent className="bg-white dark:bg-neutral-900 border border-border/50 shadow-md text-xs font-medium text-[#171717] dark:text-foreground p-2 rounded-lg z-50">
        {title}
      </TooltipContent>
    </Tooltip>
  );
}

export function SystemActivitySection({
  logs,
  isLoading = false,
  className,
}: SystemActivitySectionProps) {
  const t = useTranslations('Dashboard');
  const tEnums = useTranslations('Enums');
  const locale = useLocale();

  const getActionDotColor = (action: string) => {
    switch (action.toUpperCase()) {
      case 'UPDATE':
        return 'bg-[#eab308] text-white';
      case 'STATUS_CHANGE':
        return 'bg-[#3b82f6] text-white';
      case 'CREATE':
        return 'bg-[#4ade80] text-white';
      case 'DELETE':
        return 'bg-rose-500 text-white';
      default:
        return 'bg-[#eab308] text-white';
    }
  };

  const getActionSymbol = (action: string) => {
    switch (action.toUpperCase()) {
      case 'UPDATE':
        return '✎';
      case 'STATUS_CHANGE':
        return '⇄';
      case 'CREATE':
        return '+';
      case 'DELETE':
        return '✕';
      default:
        return '✎';
    }
  };

  const activeLogs = logs && logs.length > 0 ? logs.slice(0, 4) : null;

  return (
    <TooltipProvider delayDuration={0}>
      <Card
        className={cn(
          'bg-card rounded-[24px] border border-border/50 shadow-sm p-6 w-full flex flex-col justify-start h-[340px]',
          className
        )}
      >
        <CardHeader className="p-0 pb-4 flex flex-row items-center justify-between shrink-0">
          <CardTitle className="text-base font-semibold tracking-tight text-foreground">
            {t('systemActivity')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 pt-1 w-full flex-1 flex flex-col justify-start">
          {isLoading ? (
            <div className="space-y-4">
              <div className="w-full h-12 bg-muted animate-pulse rounded-lg" />
              <div className="w-full h-12 bg-muted animate-pulse rounded-lg" />
              <div className="w-full h-12 bg-muted animate-pulse rounded-lg" />
            </div>
          ) : activeLogs ? (
            <div className="relative flex flex-col space-y-4">
              {activeLogs.map((log, idx) => {
                const isLast = idx === activeLogs.length - 1;
                const dotColor = getActionDotColor(log.action);
                const symbol = getActionSymbol(log.action);
                const actorRole = formatRole(log.user?.role || 'SYSTEM', tEnums);
                const actorName = log.summary || `${log.action} ${log.entity}`;
                const timeAgo = formatRelativeTime(log.createdAt, locale);

                return (
                  <div key={log.id} className="relative flex items-start gap-3.5 group">
                    <div className="flex flex-col items-center shrink-0 relative">
                      <span
                        className={cn(
                          'w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold z-10 shrink-0 shadow-xs',
                          dotColor
                        )}
                      >
                        {symbol}
                      </span>
                      {!isLast && (
                        <div className="w-[1.5px] bg-border absolute top-5 bottom-0 left-[9.25px] -mb-4 z-0" />
                      )}
                    </div>

                    <div className="flex items-baseline justify-between flex-1 min-w-0 pt-0.5">
                      <div className="flex flex-col min-w-0">
                        <SmartActivityTitle title={actorName} />
                        <span className="text-[10px] uppercase font-bold text-muted-foreground/80 tracking-wider">
                          {actorRole}
                        </span>
                      </div>
                      <span className="text-[11px] font-normal text-muted-foreground whitespace-nowrap pl-2 shrink-0">
                        {timeAgo}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Production Empty State when audit logs list is empty */
            <div className="flex flex-col items-center justify-center h-full text-center py-6 space-y-2">
              <div className="w-12 h-12 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center shrink-0">
                <Activity className="w-6 h-6 text-muted-foreground" />
              </div>
              <p className="text-sm font-semibold text-foreground">
                No Recent Activity
              </p>
              <p className="text-xs text-muted-foreground max-w-[220px] leading-relaxed">
                No audit events recorded for this property yet.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}
