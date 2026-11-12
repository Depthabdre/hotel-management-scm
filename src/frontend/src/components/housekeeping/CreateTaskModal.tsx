// frontend/src/components/housekeeping/CreateTaskModal.tsx
'use client';

import React from 'react';
import {
  useCreateHousekeepingTaskMutation,
  useHousekeepingTasksQuery,
} from '@/hooks/housekeeping/useHousekeeping';
import { useRoomsQuery } from '@/hooks/rooms/useRooms';
import { useToastStore } from '@/store/toast.store';
import { HouseKeepingType } from '@/types/housekeeping';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import { AlertCircle, Wrench, Paintbrush } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

interface CreateTaskModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialType?: HouseKeepingType;
  initialRoomId?: number;
}

function CreateTaskFormContent({
  initialType,
  initialRoomId,
  onClose,
}: {
  initialType: HouseKeepingType;
  initialRoomId?: number;
  onClose: () => void;
}) {
  const t = useTranslations('Housekeeping');
  const tCommon = useTranslations('Common');
  const addToast = useToastStore((s) => s.addToast);
  const createMutation = useCreateHousekeepingTaskMutation();

  const [roomId, setRoomId] = React.useState<string>(initialRoomId ? String(initialRoomId) : '');
  const [taskType] = React.useState<HouseKeepingType>(initialType);
  const [note, setNote] = React.useState<string>('');

  // Fetch rooms list for selection
  const { data: roomsData, isLoading: roomsLoading } = useRoomsQuery({ limit: 100 });

  // Fetch active pending tasks to detect rooms with existing tasks
  const { data: pendingTasksData } = useHousekeepingTasksQuery({ status: 'PENDING', limit: 100 });

  // Map of roomId -> active pending task details
  const pendingTaskMap = React.useMemo(() => {
    const map = new Map<number, { taskType: string }>();
    const tasks = pendingTasksData?.data ?? [];
    tasks.forEach((item) => {
      if (item.roomId) map.set(item.roomId, { taskType: item.taskType });
    });
    return map;
  }, [pendingTasksData?.data]);

  const roomOptions = React.useMemo(() => {
    const list = roomsData?.data ?? [];
    return list.map((room) => {
      const pendingInfo = pendingTaskMap.get(room.id);
      const pendingLabel = pendingInfo
        ? ` — ${pendingInfo.taskType === 'CLEANING' ? t('cleaning') : t('maintenance')}`
        : '';
      return {
        value: String(room.id),
        label: t('createTask.roomOption', { number: room.number }),
        description: `${room.type}${pendingLabel}`,
      };
    });
  }, [roomsData?.data, pendingTaskMap, t]);

  const selectedRoomIdNum = roomId ? Number(roomId) : null;
  const existingPendingTask = selectedRoomIdNum ? pendingTaskMap.get(selectedRoomIdNum) : null;

  const isMaintenance = taskType === 'MAINTENANCE';

  const maintenancePresets = [
    t('createTask.presets.acHeating'),
    t('createTask.presets.plumbing'),
    t('createTask.presets.electrical'),
    t('createTask.presets.brokenLock'),
    t('createTask.presets.tvElectronics'),
    t('createTask.presets.furnitureDamage'),
  ];

  const cleaningPresets = [
    t('createTask.presets.fullTurnover'),
    t('createTask.presets.dailyLinen'),
    t('createTask.presets.deepSanitization'),
    t('createTask.presets.towelRestock'),
  ];

  const handleSubmit = async () => {
    if (!roomId) {
      addToast(t('createTask.selectRoomError'), 'error');
      return;
    }

    try {
      await createMutation.mutateAsync({
        roomId: Number(roomId),
        taskType,
        note: note.trim() || undefined,
      });
      addToast(
        isMaintenance
          ? t('createTask.maintenanceReportedSuccess')
          : t('createTask.cleaningCreatedSuccess'),
        'success'
      );
      onClose();
    } catch (err) {
      const message = (err as Error)?.message ?? t('createTask.failedToCreate');
      addToast(message, 'error');
    }
  };

  return (
    <>
      <DialogHeader className="pb-1 border-b border-border/40">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'size-10 rounded-2xl flex items-center justify-center shrink-0 shadow-2xs border',
              isMaintenance
                ? 'bg-amber-100 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                : 'bg-primary/20 border-primary/30 text-foreground'
            )}
          >
            {isMaintenance ? <Wrench className="w-5 h-5" /> : <Paintbrush className="w-5 h-5" />}
          </div>
          <div className="flex flex-col text-left">
            <DialogTitle className="text-base sm:text-lg font-semibold tracking-tight text-foreground font-poppins">
              {isMaintenance ? t('createTask.maintenanceTitle') : t('createTask.cleaningTitle')}
            </DialogTitle>
            <span className="text-xs text-muted-foreground font-normal font-poppins">
              {t('createTask.description')}
            </span>
          </div>
        </div>
      </DialogHeader>

      <div className="flex flex-col gap-4 py-1 font-poppins">
        {/* Target Room Selection */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-foreground">
            {t('createTask.targetRoom')} <span className="text-destructive">*</span>
          </label>
          <Combobox
            options={roomOptions}
            value={roomId}
            onChange={setRoomId}
            placeholder={roomsLoading ? '...' : t('createTask.selectRoomPlaceholder')}
            searchPlaceholder={t('createTask.searchRoomPlaceholder')}
            emptyText={t('createTask.noRoomsFound')}
            disabled={roomsLoading}
          />
        </div>

        {/* Pending Task Warning Banner */}
        {existingPendingTask && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 text-xs leading-relaxed">
            <AlertCircle className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div>
              {t('createTask.pendingWarning', {
                type: existingPendingTask.taskType === 'CLEANING' ? t('cleaning') : t('maintenance'),
              })}
            </div>
          </div>
        )}

        {/* Issue Description / Note Input + Presets */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-foreground">
              {t('createTask.customNotes')}
            </label>
            <span className="text-[10px] text-muted-foreground font-normal">
              {isMaintenance ? t('createTask.commonIssues') : t('createTask.commonTasks')}
            </span>
          </div>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              isMaintenance
                ? t('createTask.maintenanceNotesPlaceholder')
                : t('createTask.cleaningNotesPlaceholder')
            }
            rows={3}
            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-white dark:bg-card text-foreground text-xs outline-none focus-visible:ring-1 focus-visible:ring-primary resize-none shadow-2xs placeholder:text-muted-foreground font-poppins"
          />

          {/* Quick Suggestion Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {(isMaintenance ? maintenancePresets : cleaningPresets).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setNote(preset)}
                className="text-[10px] px-2.5 py-1 rounded-full bg-secondary hover:bg-secondary-hover text-muted-foreground hover:text-foreground border border-border transition-colors cursor-pointer font-poppins"
              >
                + {preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      <DialogFooter className="flex flex-row items-center justify-end gap-3 pt-3 border-t border-border/40 mt-1 font-poppins">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="h-10 px-6 min-w-[100px] rounded-full font-medium text-xs sm:text-sm border border-border bg-secondary hover:bg-secondary-hover text-foreground transition-all cursor-pointer font-poppins shrink-0 whitespace-nowrap"
        >
          {tCommon('cancel')}
        </Button>
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={createMutation.isPending || !roomId}
          className={cn(
            'h-10 px-6 min-w-[130px] font-semibold text-xs sm:text-sm rounded-full shadow-xs transition-all active:scale-[0.99] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 font-poppins shrink-0 whitespace-nowrap',
            isMaintenance
              ? 'bg-amber-500 hover:bg-amber-600 text-white dark:bg-amber-600 dark:hover:bg-amber-500'
              : 'bg-primary hover:bg-primary-hover text-primary-foreground'
          )}
        >
          {createMutation.isPending
            ? t('createTask.creating')
            : isMaintenance
              ? t('createTask.reportIssue')
              : t('createTask.assignTask')}
        </Button>
      </DialogFooter>
    </>
  );
}

export function CreateTaskModal({
  open,
  onOpenChange,
  initialType = 'CLEANING',
  initialRoomId,
}: CreateTaskModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card rounded-[24px] border border-border shadow-2xl p-6 flex flex-col gap-4">
        {open && (
          <CreateTaskFormContent
            initialType={initialType}
            initialRoomId={initialRoomId}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

