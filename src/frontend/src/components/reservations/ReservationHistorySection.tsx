import React, { useState } from 'react';
import { CircleAlert, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuditLogsQuery } from '@/hooks/audit/useAuditLogs';
import { cn } from '@/lib/utils';
import { useLocale, useTranslations } from 'next-intl';
import { formatAuditAction, formatDateTime, formatRole } from '@/lib/i18n/formatters';

interface ReservationHistorySectionProps {
  reservationId: number;
}

export function ReservationHistorySection({ reservationId }: ReservationHistorySectionProps) {
  const locale = useLocale();
  const tReservations = useTranslations('Reservations');
  const tEnums = useTranslations('Enums');

  const [isOpen, setIsOpen] = useState(true);
  const { data: response, isLoading } = useAuditLogsQuery({ entity: 'Reservation', entityId: reservationId });

  const logs = response?.data || [];

  if (isLoading) {
    return (
      <div className="mt-6 w-full bg-secondary dark:bg-[#232a2e] rounded-2xl p-4 animate-pulse flex items-center justify-between shadow-2xs border border-border">
        <div className="h-6 w-32 bg-muted rounded"></div>
      </div>
    );
  }

  if (!logs.length) {
    return null;
  }

  const latestLog = logs[0];
  const formattedLatestTime = latestLog.createdAt ? formatDateTime(latestLog.createdAt, locale) : '';

  const getActionIcon = (action: string) => {
    switch (action.toUpperCase()) {
      case 'CREATE':
        return { symbol: '+', bgColor: 'bg-emerald-500 text-white dark:bg-emerald-600' };
      case 'UPDATE':
        return { symbol: '✎', bgColor: 'bg-amber-500 text-white dark:bg-amber-600' };
      case 'STATUS_CHANGE':
        return { symbol: '⇄', bgColor: 'bg-blue-500 text-white dark:bg-blue-600' };
      default:
        return { symbol: '✎', bgColor: 'bg-amber-500 text-white dark:bg-amber-600' };
    }
  };

  const getActionTitle = (action: string) => {
    return formatAuditAction(action, tEnums);
  };

  return (
    <div className="mt-6 flex flex-col w-full rounded-2xl overflow-hidden transition-all duration-300 shadow-2xs border border-border">
      {/* Header */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex items-center justify-between bg-secondary dark:bg-[#232a2e] px-5 py-4 cursor-pointer hover:brightness-[0.98] transition-colors",
          !isOpen ? "rounded-2xl" : "rounded-t-2xl border-b border-border"
        )}
      >
        <div className="flex items-start gap-3">
          <CircleAlert size={20} className="text-foreground mt-0.5 shrink-0" />
          <div className="flex flex-col">
            <h3 className="text-[15px] font-semibold text-foreground font-poppins">{tReservations('reservationHistory')}</h3>
            <p className="text-[13px] text-muted-foreground font-medium font-poppins mt-0.5">
              {tReservations('activitiesSummary', {
                count: logs.length,
                latest: getActionTitle(latestLog.action),
                time: formattedLatestTime,
              })}
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label={tReservations('reservationHistory')}
          className="text-muted-foreground p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-full transition-colors"
        >
          {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>
      </div>

      {/* Body */}
      {isOpen && (
        <div className="bg-card dark:bg-[#1a2024] px-6 py-6 pb-8 rounded-b-2xl">
          <div className="relative flex flex-col space-y-8 ml-2 mt-2">
            {/* Continuous Timeline Track Line (Industry Standard) */}
            {logs.length > 1 && (
              <div
                className="absolute top-2.5 bottom-2.5 left-2.5 w-0.5 -translate-x-1/2 bg-border dark:bg-[#354141] z-0"
                aria-hidden="true"
              />
            )}

            {logs.map((log) => {
              const { symbol, bgColor } = getActionIcon(log.action);
              const formattedTime = log.createdAt ? formatDateTime(log.createdAt, locale) : '';
              const actorRole = log.user?.role ? formatRole(log.user.role, tEnums) : tReservations('system');
              const actorName = log.user ? `${log.user.firstName} ${log.user.lastName}` : tReservations('system');
              const actorString = `${actorName} • <span class="capitalize">${actorRole}</span>`;

              return (
                <div key={log.id} className="relative flex items-start gap-6 group">
                  <div className="flex items-center justify-center shrink-0 relative z-10">
                    <span className={cn("w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shadow-xs z-10", bgColor)}>
                      {symbol}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0 pt-0.5 flex justify-between gap-4">
                    <div className="flex flex-col">
                      <span className="text-[13px] font-semibold text-foreground font-poppins">{getActionTitle(log.action)}</span>
                      <span className="text-[12px] font-medium text-foreground/90 mt-2 pl-1 font-poppins">{log.summary}</span>
                      <span
                        className="text-[12px] font-normal text-muted-foreground mt-1 pl-1 font-poppins"
                        dangerouslySetInnerHTML={{ __html: actorString }}
                      />
                    </div>
                    <span className="text-[13px] font-medium text-muted-foreground whitespace-nowrap shrink-0 font-poppins">{formattedTime}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

