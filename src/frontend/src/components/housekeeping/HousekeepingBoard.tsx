// frontend/src/components/housekeeping/HousekeepingBoard.tsx
'use client';

import React from 'react';
import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import { SearchInput } from '@/components/ui/SearchInput';
import {
  Eye,
  CheckCircle2,
  Plus,
  MoreHorizontal,
  Paintbrush,
  Wrench,
  UserRound,
  RefreshCcw,
} from 'lucide-react';
import { HouseKeepingTask, HouseKeepingStatus, HouseKeepingType } from '@/types/housekeeping';
import { useHousekeepingTasksQuery, useUpdateHousekeepingTaskStatusMutation } from '@/hooks/housekeeping/useHousekeeping';
import { useHousekeepingStore } from '@/store/housekeeping.store';
import { useAuthStore } from '@/store/auth.store';
import { useToastStore } from '@/store/toast.store';
import { useLocale, useTranslations } from 'next-intl';
import { formatTime } from '@/lib/i18n/formatters';
import { TaskDetailDrawer } from './TaskDetailDrawer';
import { CreateTaskModal } from './CreateTaskModal';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type StatusFilter = 'ALL' | HouseKeepingStatus;
type TypeFilter = 'ALL' | HouseKeepingType;

const PAGE_OPTIONS = [5, 10, 20, 50];

function getStatusBadge(status: HouseKeepingStatus) {
  switch (status) {
    case 'DONE':
      return 'bg-emerald-100 border-emerald-300 text-txt-primary dark:bg-emerald-950/50 dark:border-emerald-700/60 dark:text-emerald-300';
    case 'PENDING':
    default:
      return 'bg-yellow-200 border-yellow-400 text-txt-primary dark:bg-amber-950/50 dark:border-amber-700/60 dark:text-amber-300';
  }
}

function Badge({ label, className }: { label: string; className: string }) {
  return (
    <span className={`inline-flex items-center justify-center min-w-[90px] h-[28px] px-[8px] text-[12px] font-semibold rounded-[16px] border text-center font-poppins ${className}`}>
      {label}
    </span>
  );
}

function formatTaskTime(dateStr: string, locale: string = 'en') {
  return formatTime(dateStr, locale);
}

export function HousekeepingBoard() {
  const locale = useLocale();
  const t = useTranslations('Housekeeping');
  const tCommon = useTranslations('Common');

  const role = useAuthStore((s) => s.user?.role);
  const canUpdateStatus = role ? ['OWNER', 'MANAGER', 'ADMIN', 'HOUSE_KEEPING'].includes(role) : false;
  const addToast = useToastStore((s) => s.addToast);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlSearch = searchParams.get('search') || '';
  const urlPage = Number(searchParams.get('page')) || 1;
  const urlTaskId = searchParams.get('taskId') ? Number(searchParams.get('taskId')) : undefined;

  const [limit, setLimit] = React.useState<number>(5);
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('ALL');
  const [typeFilter, setTypeFilter] = React.useState<TypeFilter>('ALL');

  const [createOpen, setCreateOpen] = React.useState(false);
  const [createTaskType, setCreateTaskType] = React.useState<HouseKeepingType>('CLEANING');
  const [createRoomId, setCreateRoomId] = React.useState<number | undefined>();
  const [selectedTask, setSelectedTask] = React.useState<HouseKeepingTask | null>(null);

  // Auto-open task drawer when taskId query param is present or item is selected
  const detailTask = React.useMemo(() => {
    if (selectedTask) return selectedTask;
    if (urlTaskId && !isNaN(urlTaskId) && urlTaskId > 0) {
      return { id: urlTaskId } as HouseKeepingTask;
    }
    return null;
  }, [selectedTask, urlTaskId]);

  const handleOpenCreateCleaning = (roomId?: number) => {
    setCreateTaskType('CLEANING');
    setCreateRoomId(roomId);
    setCreateOpen(true);
  };

  const handleOpenReportMaintenance = (roomId?: number) => {
    setCreateTaskType('MAINTENANCE');
    setCreateRoomId(roomId);
    setCreateOpen(true);
  };

  const filters = React.useMemo(
    () => ({
      status: statusFilter === 'ALL' ? undefined : statusFilter,
      taskType: typeFilter === 'ALL' ? undefined : typeFilter,
      search: urlSearch || undefined,
      page: urlPage,
      limit,
    }),
    [statusFilter, typeFilter, urlSearch, urlPage, limit],
  );

  const { data, isLoading, refetch } = useHousekeepingTasksQuery(filters);
  const taskUpdates = useHousekeepingStore((s) => s.taskUpdates);
  const statusMutation = useUpdateHousekeepingTaskStatusMutation();

  const tasks = React.useMemo<HouseKeepingTask[]>(() => {
    const base = data?.data ?? [];
    return base.map((tItem) => {
      const live = taskUpdates[tItem.id];
      if (!live) return tItem;
      return {
        ...tItem,
        status: (live.status as HouseKeepingStatus) ?? tItem.status,
      };
    });
  }, [data, taskUpdates]);

  const totalPages = Math.ceil((data?.meta.total ?? 1) / limit) || 1;

  const getPaginationItems = (currentPage: number, lastPage: number) => {
    if (lastPage <= 3) {
      return Array.from({ length: lastPage }, (_, i) => i + 1);
    }
    if (currentPage === 1) {
      return [1, 2, 3];
    }
    if (currentPage === lastPage) {
      return [lastPage - 2, lastPage - 1, lastPage];
    }
    return [currentPage - 1, currentPage, currentPage + 1];
  };

  const handleComplete = async (task: HouseKeepingTask, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await statusMutation.mutateAsync({ id: task.id, payload: { status: 'DONE' } });
      addToast(t('taskMarkedDone'), 'success');
    } catch (err) {
      const message = (err as Error)?.message ?? t('failedToCompleteTask');
      addToast(message, 'error');
    }
  };

  const handleView = (task: HouseKeepingTask, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedTask(task);
  };

  return (
    <div className="w-full flex flex-col min-h-0 h-full font-poppins">
      <div className="flex flex-col gap-4 shrink-0">
        {/* Header Bar with Right-Corner Refresh Button */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base lg:text-lg font-medium tracking-tight text-foreground font-poppins">
            {t('boardTitle')}
          </h2>

          <button
            type="button"
            onClick={() => {
              setStatusFilter('ALL');
              setTypeFilter('ALL');
              router.replace(pathname, { scroll: false });
              refetch();
              addToast(t('listRefreshed'), 'success');
            }}
            className="w-7 h-7 rounded-full border border-muted-foreground/40 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/60 transition-colors cursor-pointer bg-transparent outline-none focus:outline-none"
            aria-label={t('refreshList')}
            title={t('refreshList')}
          >
            <RefreshCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Filter Controls Bar with Report Maintenance & Assign Cleaning Buttons on the same row */}
        <div className="hidden lg:flex flex-wrap items-center justify-between gap-3 mb-6 w-full">
          <SearchInput
            placeholder={t('searchPlaceholder')}
            containerClassName="w-full lg:flex-1 lg:max-w-xl"
            className="h-10 rounded-full text-sm font-poppins"
          />

          <div className="flex items-center gap-3 w-full lg:w-auto lg:ml-auto flex-wrap sm:flex-nowrap">
            <Select
              value={typeFilter}
              onValueChange={(v) => setTypeFilter(v as TypeFilter)}
            >
              <SelectTrigger className="!h-10 w-40 bg-card border-border rounded-full text-xs font-medium text-foreground justify-center gap-2 cursor-pointer hover:bg-secondary/50 font-poppins">
                <SelectValue placeholder={t('taskType')} />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border text-popover-foreground font-poppins">
                <SelectItem value="ALL">{t('allTypes')}</SelectItem>
                <SelectItem value="CLEANING">{t('cleaning')}</SelectItem>
                <SelectItem value="MAINTENANCE">{t('maintenance')}</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as StatusFilter)}
            >
              <SelectTrigger className="!h-10 w-40 bg-card border-border rounded-full text-xs font-medium text-foreground justify-center gap-2 cursor-pointer hover:bg-secondary/50 font-poppins">
                <SelectValue placeholder={t('taskStatus')} />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border text-popover-foreground font-poppins">
                <SelectItem value="ALL">{t('allStatuses')}</SelectItem>
                <SelectItem value="PENDING">{t('pending')}</SelectItem>
                <SelectItem value="DONE">{t('done')}</SelectItem>
              </SelectContent>
            </Select>

            {/* Dedicated Report Maintenance Action Button */}
            <button
              type="button"
              onClick={() => handleOpenReportMaintenance()}
              className="flex items-center justify-center gap-1.5 px-4 h-10 border border-border bg-secondary hover:bg-neutral-200/80 dark:hover:bg-secondary/80 text-foreground font-medium text-xs sm:text-sm rounded-full transition-all duration-150 active:scale-[0.97] cursor-pointer whitespace-nowrap shrink-0 shadow-2xs font-poppins"
            >
              <Wrench size={15} strokeWidth={2.2} className="text-muted-foreground shrink-0" />
              <span>{t('reportMaintenance')}</span>
            </button>

            {/* Assign Cleaning Task Button */}
            <button
              type="button"
              onClick={() => handleOpenCreateCleaning()}
              className="flex items-center justify-center gap-2 px-5 h-10 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm rounded-full transition-all duration-150 active:scale-[0.97] border border-transparent cursor-pointer whitespace-nowrap shrink-0 shadow-2xs font-poppins"
            >
              <Plus size={16} strokeWidth={2.5} className="text-primary-foreground shrink-0" />
              <span>{t('assignCleaning')}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="hidden lg:block flex-1 min-h-0 overflow-y-auto max-h-[calc(100vh-270px)] pr-1 scrollbar-hide relative">
        <table className="w-full text-left border-collapse table-fixed">
          <thead className="sticky top-0 bg-[#FAFAF9] dark:bg-secondary/70 backdrop-blur-xs z-10">
            <tr className="text-[13px] font-medium text-muted-foreground tracking-normal font-poppins">
              <th className="py-3.5 px-4 w-[16%] font-medium">{t('roomNo')}</th>
              <th className="py-3.5 px-4 w-[18%] font-medium">{t('taskType')}</th>
              <th className="py-3.5 px-4 w-[22%] font-medium">{t('createdBy')}</th>
              <th className="py-3.5 px-4 w-[18%] font-medium">{t('created')}</th>
              <th className="py-3.5 px-4 w-[16%] text-center font-medium">{t('status')}</th>
              <th className="py-3.5 px-4 w-[10%] text-right font-medium">{t('actions')}</th>
            </tr>
          </thead>
          <tbody className="text-sm font-normal text-foreground font-poppins">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-muted-foreground font-normal font-poppins">
                  {t('loadingTasks')}
                </td>
              </tr>
            ) : tasks.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-muted-foreground font-normal font-poppins">
                  {t('noTasksFound')}
                </td>
              </tr>
            ) : (
              tasks.map((task) => (
                <tr
                  key={task.id}
                  onClick={() => setSelectedTask(task)}
                  className="hover:bg-secondary/40 transition-colors cursor-pointer"
                >
                  <td className="py-4 px-4 font-normal text-foreground truncate">
                    {task.room?.number ?? '—'}
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      {task.taskType === 'CLEANING' ? (
                        <Paintbrush className="w-4 h-4 text-[#60a5fa] shrink-0" />
                      ) : (
                        <Wrench className="w-4 h-4 text-[#f87171] shrink-0" />
                      )}
                      <span className="text-foreground font-normal">
                        {task.taskType === 'CLEANING' ? t('cleaning') : t('maintenance')}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center shrink-0">
                        <UserRound className="w-3.5 h-3.5 text-muted-foreground" />
                      </div>
                      <span className="text-foreground font-normal truncate">
                        {task.createdBy ? `${task.createdBy.firstName} ${task.createdBy.lastName}` : '—'}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-foreground font-normal whitespace-nowrap">
                    {formatTaskTime(task.createdAt, locale)}
                  </td>
                  <td className="py-4 px-4 text-center">
                    <Badge
                      label={task.status === 'DONE' ? t('done') : t('pending')}
                      className={getStatusBadge(task.status)}
                    />
                  </td>
                  <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:bg-secondary transition-colors active:scale-95 ml-auto cursor-pointer"
                          title={t('actions')}
                        >
                          <MoreHorizontal className="w-5 h-5" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-[185px] rounded-2xl border-border bg-popover text-popover-foreground p-2 shadow-md font-poppins">
                        <DropdownMenuItem
                          onClick={(e) => handleView(task, e)}
                          className="cursor-pointer gap-2 text-foreground font-medium text-[13px] rounded-xl hover:bg-secondary focus:bg-secondary"
                        >
                          <Eye className="w-4 h-4 text-muted-foreground" />
                          <span>{t('viewDetails')}</span>
                        </DropdownMenuItem>

                        {task.status === 'PENDING' && canUpdateStatus && (
                          <DropdownMenuItem
                            onClick={(e) => handleComplete(task, e)}
                            className="cursor-pointer gap-2 text-green-700 dark:text-green-400 font-medium text-[13px] rounded-xl hover:bg-green-50 dark:hover:bg-green-950/40 focus:bg-green-50 focus:text-green-700 mt-1"
                          >
                            <CheckCircle2 className="w-4 h-4 text-green-600" />
                            <span>{t('markAsDone')}</span>
                          </DropdownMenuItem>
                        )}

                        {task.status === 'PENDING' && task.taskType === 'CLEANING' && (
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenReportMaintenance(task.roomId);
                            }}
                            className="cursor-pointer gap-2 text-amber-700 dark:text-amber-400 font-medium text-[13px] rounded-xl hover:bg-amber-50 dark:hover:bg-amber-950/40 focus:bg-amber-50 mt-1"
                          >
                            <Wrench className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                            <span>{t('reportMaintenance')}</span>
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="hidden lg:flex items-center justify-between pt-4 shrink-0 border-t border-border/40 mt-auto font-poppins">
        <span className="text-sm text-muted-foreground font-semibold">
          {tasks.length === 0
            ? '0 - 0'
            : `${(urlPage - 1) * limit + 1} - ${Math.min(urlPage * limit, data?.meta.total ?? 0)} / ${data?.meta.total ?? 0}`}
        </span>

        <div className="flex items-center gap-2">
          <label htmlFor="hk-limit" className="text-sm text-muted-foreground font-semibold">
            {tCommon('recordsPerPage')}
          </label>
          <select
            id="hk-limit"
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              const params = new URLSearchParams(searchParams.toString());
              params.set('page', '1');
              router.replace(`${pathname}?${params.toString()}`, { scroll: false });
            }}
            className="appearance-none bg-white dark:bg-card border border-border px-6 h-[34px] text-[15px] text-foreground font-normal rounded-full cursor-pointer outline-none focus:border-primary hover:border-border transition-all text-center"
            style={{ background: "url('data:image/svg+xml,%3csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2714%27 height=%2714%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2371717a%27 stroke-width=%272.5%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3e%3cpath d=%27m6 9 6 6 6-6%27/%3e%3c/svg%3e') no-repeat right 10px center", backgroundSize: "14px" }}
          >
            {PAGE_OPTIONS.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>

        <div className="flex items-stretch h-[34px] border border-border rounded-full overflow-hidden bg-white dark:bg-card shadow-2xs">
          <button
            disabled={urlPage === 1}
            onClick={() => {
              const params = new URLSearchParams(searchParams.toString());
              params.set('page', Math.max(1, urlPage - 1).toString());
              router.replace(`${pathname}?${params.toString()}`, { scroll: false });
            }}
            className="px-5 text-[15px] font-normal text-foreground hover:bg-secondary transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
          >
            {tCommon('previous')}
          </button>

          {getPaginationItems(urlPage, totalPages).map((pageNum) => {
            const isCurrent = pageNum === urlPage;
            return (
              <button
                key={pageNum}
                onClick={() => {
                  const params = new URLSearchParams(searchParams.toString());
                  params.set('page', pageNum.toString());
                  router.replace(`${pathname}?${params.toString()}`, { scroll: false });
                }}
                className={`min-w-[44px] flex items-center justify-center border-l border-border text-[16px] transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'text-foreground hover:bg-secondary font-normal bg-white dark:bg-card'
                }`}
              >
                {pageNum}
              </button>
            );
          })}

          <button
            disabled={urlPage === totalPages || totalPages === 0}
            onClick={() => {
              const params = new URLSearchParams(searchParams.toString());
              params.set('page', Math.min(totalPages, urlPage + 1).toString());
              router.replace(`${pathname}?${params.toString()}`, { scroll: false });
            }}
            className="px-5 border-l border-border text-[15px] font-normal text-foreground hover:bg-secondary transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
          >
            {tCommon('next')}
          </button>
        </div>
      </div>

      <CreateTaskModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        initialType={createTaskType}
        initialRoomId={createRoomId}
      />
      <TaskDetailDrawer
        task={detailTask}
        onOpenChange={(o) => {
          if (!o) {
            setSelectedTask(null);
            if (urlTaskId) {
              const params = new URLSearchParams(searchParams.toString());
              params.delete('taskId');
              const newUrl = params.toString() ? `${pathname}?${params.toString()}` : pathname;
              router.replace(newUrl, { scroll: false });
            }
          }
        }}
      />
    </div>
  );
}

