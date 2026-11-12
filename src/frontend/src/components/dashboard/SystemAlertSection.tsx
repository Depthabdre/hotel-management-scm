'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { AlertCircle } from 'lucide-react';
import { cn, formatDateTime } from '@/lib/utils';
import { SystemLogItem } from '@/types/systemLogs';
import { useLocale, useTranslations } from 'next-intl';

export interface SystemAlertItem {
  id: string | number;
  device: string;
  timestamp: string;
  actor: string;
  status: string | number;
  ip: string;
}

export interface SystemAlertSectionProps {
  alerts?: (SystemLogItem | SystemAlertItem)[];
  isLoading?: boolean;
  className?: string;
}

function getStatusBadgeStyle(status: number | string) {
  const codeNum = typeof status === 'number' ? status : parseInt(status, 10);

  if (codeNum >= 500) {
    return 'bg-[#fee2e2] text-[#dc2626] dark:bg-rose-950/70 dark:text-rose-300';
  }
  if (codeNum === 403 || codeNum === 401) {
    return 'bg-[#fde8e8] text-[#991b1b] dark:bg-rose-950/60 dark:text-rose-300';
  }
  if (codeNum >= 400) {
    return 'bg-[#fef9c3] text-[#ca8a04] dark:bg-amber-950/70 dark:text-amber-300';
  }
  return 'bg-[#dcfce7] text-[#16a34a] dark:bg-emerald-950/70 dark:text-emerald-300';
}

export function SystemAlertSection({
  alerts = [],
  isLoading = false,
  className,
}: SystemAlertSectionProps) {
  const locale = useLocale();
  const t = useTranslations('Dashboard');

  return (
    <Card
      className={cn(
        'rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col',
        className
      )}
    >
      <CardHeader className="p-0 pb-4 flex flex-row items-center justify-between border-b border-border/50">
        <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-primary" />
          {t('systemAlerts')}
        </CardTitle>
        <span className="text-[11px] font-normal text-muted-foreground">
          {alerts.length} {t('activeAlerts')}
        </span>
      </CardHeader>
      <CardContent className="p-0 pt-4 flex-1 flex flex-col min-h-0">
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center min-h-[140px] text-xs text-muted-foreground">
            {t('loadingAlerts')}
          </div>
        ) : alerts.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center min-h-[140px] text-xs text-muted-foreground gap-2">
            <span className="text-xl">🛡️</span>
            <p>{t('noSystemAlerts')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full text-left">
              <TableHeader>
                <TableRow className="border-b border-border hover:bg-transparent">
                  <TableHead className="font-medium text-xs text-muted-foreground py-3">Endpoint / Request</TableHead>
                  <TableHead className="font-medium text-xs text-muted-foreground py-3">{t('time')}</TableHead>
                  <TableHead className="font-medium text-xs text-muted-foreground py-3">Actor</TableHead>
                  <TableHead className="font-medium text-xs text-muted-foreground py-3 text-center">{t('status')}</TableHead>
                  <TableHead className="font-medium text-xs text-muted-foreground py-3 text-right">IP Address</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="font-normal text-foreground">
                {alerts.map((item) => {
                  const isLogItem = 'method' in item;
                  const endpoint = isLogItem ? `${item.method} ${item.path}` : item.device;
                  const timestamp = isLogItem ? formatDateTime(item.createdAt, locale) : item.timestamp;
                  const actorName = isLogItem ? (item.actor ? item.actor.name : 'Unknown') : item.actor;
                  const statusVal = isLogItem ? item.statusCode : item.status;
                  const ipAddr = isLogItem ? item.ip : item.ip;

                  return (
                    <TableRow
                      key={item.id}
                      className="border-b border-border/50 hover:bg-secondary/40 transition-colors"
                    >
                      <TableCell className="font-normal text-xs text-foreground py-3.5 max-w-[200px] truncate" title={endpoint}>
                        {endpoint}
                      </TableCell>
                      <TableCell className="text-xs text-foreground font-normal py-3.5 whitespace-nowrap">
                        {timestamp}
                      </TableCell>
                      <TableCell className="text-xs text-foreground font-normal py-3.5">
                        {actorName}
                      </TableCell>
                      <TableCell className="py-3.5 text-center">
                        <span
                          className={cn(
                            'text-[10px] font-semibold px-2.5 py-1 rounded-full border-0',
                            getStatusBadgeStyle(statusVal)
                          )}
                        >
                          {statusVal}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-foreground font-mono font-normal text-right py-3.5">
                        {ipAddr}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
