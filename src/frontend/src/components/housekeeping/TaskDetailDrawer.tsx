// frontend/src/components/housekeeping/TaskDetailDrawer.tsx
'use client';

import React from 'react';
import {
  useHousekeepingTaskDetailQuery,
  useUpdateHousekeepingTaskStatusMutation,
  useCreateHousekeepingTaskMutation,
} from '@/hooks/housekeeping/useHousekeeping';
import { useToastStore } from '@/store/toast.store';
import { useAuthStore } from '@/store/auth.store';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { HouseKeepingTask } from '@/types/housekeeping';
import { useTranslations } from 'next-intl';
import { Paintbrush, Wrench } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TaskDetailDrawerProps {
  task: HouseKeepingTask | null;
  onOpenChange: (open: boolean) => void;
  defaultMode?: 'view' | 'report';
}

export function TaskDetailDrawer({ task, onOpenChange, defaultMode = 'view' }: TaskDetailDrawerProps) {
  const t = useTranslations('Housekeeping');
  const addToast = useToastStore((s) => s.addToast);
  const role = useAuthStore((s) => s.user?.role);
  const canUpdateStatus = role ? ['OWNER', 'MANAGER', 'ADMIN', 'HOUSE_KEEPING'].includes(role) : false;

  const statusMutation = useUpdateHousekeepingTaskStatusMutation();
  const createMutation = useCreateHousekeepingTaskMutation();

  const { data: detailData, isLoading } = useHousekeepingTaskDetailQuery(task?.id ?? 0, !!task);
  const current = detailData?.data ?? task;

  const [issueNote, setIssueNote] = React.useState('');

  const open = !!task;

  const handleReportIssue = async () => {
    if (!current) return;
    try {
      await createMutation.mutateAsync({
        roomId: current.roomId,
        taskType: 'MAINTENANCE',
        note: issueNote.trim() || undefined,
      });
      addToast(t('drawer.maintenanceCreated'), 'success');
      setIssueNote('');
      onOpenChange(false);
    } catch (err) {
      const message = (err as Error)?.message ?? t('drawer.failedToReport');
      addToast(message, 'error');
    }
  };

  const handleComplete = async () => {
    if (!current) return;
    try {
      await statusMutation.mutateAsync({ id: current.id, payload: { status: 'DONE' } });
      addToast(t('taskMarkedDone'), 'success');
      onOpenChange(false);
    } catch (err) {
      const message = (err as Error)?.message ?? t('failedToCompleteTask');
      addToast(message, 'error');
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) { setIssueNote(''); }
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md font-poppins">
        <DialogHeader>
          <DialogTitle className="font-poppins">
            {t('drawer.taskTitle', { number: current?.room?.number ?? '—' })}
          </DialogTitle>
        </DialogHeader>

        {isLoading || !current ? (
          <div className="py-8 text-center text-muted-foreground font-poppins">{t('drawer.loading')}</div>
        ) : (
          <div className="flex flex-col gap-4 py-2 font-poppins">
            {/* Status Badge */}
            <div className="flex items-center justify-between gap-4 text-sm font-poppins">
              <span className="text-muted-foreground shrink-0">{t('drawer.status')}</span>
              <span
                className={cn(
                  'inline-flex items-center justify-center min-w-[90px] h-[28px] px-3 text-xs font-semibold rounded-full border text-center font-poppins',
                  current.status === 'DONE'
                    ? 'bg-emerald-100 border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-700/60 dark:text-emerald-300'
                    : 'bg-amber-100 border-amber-300 text-amber-800 dark:bg-amber-950/50 dark:border-amber-700/60 dark:text-amber-300'
                )}
              >
                {current.status === 'DONE' ? t('done') : t('pending')}
              </span>
            </div>

            {/* Task Type with Icon */}
            <div className="flex items-center justify-between gap-4 text-sm font-poppins">
              <span className="text-muted-foreground shrink-0">{t('drawer.type')}</span>
              <span className="inline-flex items-center gap-1.5 font-normal text-foreground">
                {current.taskType === 'CLEANING' ? (
                  <>
                    <Paintbrush className="w-4 h-4 text-[#60a5fa] shrink-0" />
                    <span>{t('cleaning')}</span>
                  </>
                ) : (
                  <>
                    <Wrench className="w-4 h-4 text-[#f87171] shrink-0" />
                    <span>{t('maintenance')}</span>
                  </>
                )}
              </span>
            </div>

            <Row label={t('drawer.note')} value={current.note ?? '—'} />
            <Row
              label={t('drawer.createdBy')}
              value={current.createdBy ? `${current.createdBy.firstName} ${current.createdBy.lastName}` : '—'}
            />

            {defaultMode === 'view' && (
              <div className="flex items-center justify-end gap-3 border-t border-border/40 pt-4 font-poppins">
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="inline-flex items-center justify-center h-10 px-6 min-w-[100px] rounded-full bg-secondary hover:bg-secondary-hover border border-border text-foreground font-medium text-xs sm:text-sm transition-all cursor-pointer font-poppins shrink-0 whitespace-nowrap active:scale-[0.98]"
                >
                  {t('drawer.close')}
                </button>
                {current.status === 'PENDING' && canUpdateStatus && (
                  <button
                    type="button"
                    onClick={handleComplete}
                    disabled={statusMutation.isPending}
                    className="inline-flex items-center justify-center h-10 px-6 min-w-[120px] rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-xs sm:text-sm shadow-xs transition-all active:scale-[0.98] cursor-pointer font-poppins shrink-0 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {statusMutation.isPending ? t('drawer.completing') : t('drawer.markDone')}
                  </button>
                )}
              </div>
            )}

            {current.taskType === 'CLEANING' && current.status !== 'DONE' && (
              <div className="flex flex-col gap-2 border-t border-border/40 pt-4 font-poppins">
                <label className="text-xs font-semibold text-foreground">
                  {t('drawer.reportMaintenanceTitle')}
                </label>
                <textarea
                  value={issueNote}
                  onChange={(e) => setIssueNote(e.target.value)}
                  placeholder={t('drawer.describeIssuePlaceholder')}
                  rows={3}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-white dark:bg-card text-foreground placeholder:text-muted-foreground text-xs outline-none focus-visible:ring-1 focus-visible:ring-primary resize-none font-poppins"
                />
                <button
                  type="button"
                  onClick={handleReportIssue}
                  disabled={createMutation.isPending || !issueNote.trim()}
                  className="inline-flex items-center justify-center h-10 px-6 w-full rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs sm:text-sm font-semibold shadow-xs transition-all active:scale-[0.99] cursor-pointer font-poppins whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {createMutation.isPending ? t('drawer.reporting') : t('drawer.reportIssueButton')}
                </button>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm font-poppins">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="text-foreground font-normal text-right">{value}</span>
    </div>
  );
}


