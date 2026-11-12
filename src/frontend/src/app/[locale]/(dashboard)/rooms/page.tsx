// frontend/src/app/[locale]/(dashboard)/rooms/page.tsx
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { useToastStore } from '@/store/toast.store';
import {
  useRoomsQuery,
  useRoomStatsQuery,
  useDeactivateRoomMutation,
} from '@/hooks/rooms/useRooms';
import { RoomsStats } from '@/components/rooms/RoomsStats';
import { RoomsTable } from '@/components/rooms/RoomsTable';
import { RoomsFilterModal } from '@/components/rooms/RoomsFilterModal';
import { RoomForm } from '@/components/rooms/RoomForm';
import { Room, RoomStatus, RoomType } from '@/types/rooms';
import { Search, ListFilter, Plus, RefreshCcw } from 'lucide-react';
import { SearchInput } from '@/components/ui/SearchInput';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatRoomStatus, formatRoomType } from '@/lib/i18n/formatters';
import { usePageTour } from '@/components/guidance/useGuidanceStore';

interface FilterState {
  status?: RoomStatus | '';
  type?: RoomType | '';
  includeInactive: boolean;
}

type ActiveView = 'LIST' | 'CREATE' | 'EDIT';

const ROOM_TYPES_LIST: RoomType[] = [
  'SINGLE',
  'DOUBLE',
  'TWIN',
  'SUITE',
  'DELUXE',
  'FAMILY',
  'STANDARD',
];

const ROOM_STATUSES_LIST: RoomStatus[] = [
  'AVAILABLE',
  'MAINTENANCE',
  'OCCUPIED',
  'CLEANING',
  'OUT_OF_ORDER',
];

function RoomsPageContent() {
  const tRooms = useTranslations('Rooms');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');

  // Automatically triggers first-encounter step-by-step guidance for Rooms
  usePageTour('ROOMS');

  const addToast = useToastStore((state) => state.addToast);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlSearch = searchParams.get('search') || '';
  const urlPage = Number(searchParams.get('page')) || 1;

  // Pagination & Filtering state
  const [limit, setLimit] = useState(5);
  const [mobileLimit, setMobileLimit] = useState(5);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(max-width: 1023px)').matches
      : false
  );
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const mobileLoadMoreRef = useRef<HTMLDivElement | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    status: '',
    type: '',
    includeInactive: false,
  });

  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // View Orchestration State
  const [activeView, setActiveView] = useState<ActiveView>('LIST');
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);

  const { data: statsData, isLoading: isStatsLoading, refetch: refetchStats } = useRoomStatsQuery();

  const queryPage = isMobile ? 1 : urlPage;
  const queryLimit = isMobile ? mobileLimit : limit;

  const {
    data: tableData,
    isLoading: isTableLoading,
    isFetching: isTableFetching,
    refetch: refetchTable,
  } = useRoomsQuery({
    page: queryPage,
    limit: queryLimit,
    status: filters.status || undefined,
    type: filters.type || undefined,
    search: urlSearch || undefined,
    includeInactive: filters.includeInactive,
  });

  const deactivateMutation = useDeactivateRoomMutation();
  const [deactivateConfirmOpen, setDeactivateConfirmOpen] = useState(false);
  const [deactivateRoomId, setDeactivateRoomId] = useState<number | null>(null);

  const handleDeactivate = (id: number) => {
    setDeactivateRoomId(id);
    setDeactivateConfirmOpen(true);
  };

  const handleConfirmDeactivate = async () => {
    if (deactivateRoomId) {
      try {
        await deactivateMutation.mutateAsync(deactivateRoomId, {
          onSuccess: () => {
            addToast(tRooms('roomDeletedSuccess'), 'success');
          },
        });
      } catch {
        // HmsError is caught automatically
      }
    }
    setDeactivateConfirmOpen(false);
    setDeactivateRoomId(null);
  };

  const handleApplyFilters = (newFilters: FilterState) => {
    setFilters(newFilters);
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', '1');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    setMobileLimit(5);
  };

  const handleRefresh = () => {
    setFilters({
      status: '',
      type: '',
      includeInactive: false,
    });
    setIsFilterOpen(false);
    router.replace(pathname, { scroll: false });
    refetchStats();
    refetchTable();
    addToast(tRooms('roomsRefreshed'), 'success');
  };

  const handleOpenCreate = () => {
    setSelectedRoom(null);
    setActiveView('CREATE');
  };

  const handleOpenEdit = (room: Room) => {
    setSelectedRoom(room);
    setActiveView('EDIT');
  };

  const handleCloseForm = () => {
    setSelectedRoom(null);
    setActiveView('LIST');
    refetchTable();
    refetchStats();
  };

  const rawRooms = tableData?.data || [];
  const totalRooms = tableData?.meta?.total || 0;
  const hasMoreMobileRooms = isMobile && rawRooms.length < totalRooms;

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 1023px)');
    const updateIsMobile = (event: MediaQueryListEvent) => {
      setIsMobile(event.matches);
    };

    mediaQuery.addEventListener('change', updateIsMobile);

    return () => {
      mediaQuery.removeEventListener('change', updateIsMobile);
    };
  }, []);

  useEffect(() => {
    if (!isMobile || activeView !== 'LIST' || !hasMoreMobileRooms) return;

    const sentinel = mobileLoadMoreRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !isTableFetching) {
          setMobileLimit((current) => Math.min(current + 5, totalRooms || current + 5));
        }
      },
      { root: null, rootMargin: '180px 0px', threshold: 0.1 }
    );

    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [activeView, hasMoreMobileRooms, isMobile, isTableFetching, totalRooms]);

  return (
    <div className="flex flex-col gap-6 lg:h-full pb-2 lg:overflow-hidden lg:px-2">
      <div className="lg:hidden fixed top-1/2 left-[18px] z-40 -translate-y-1/2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setIsMobileSearchOpen((value) => !value)}
          aria-label={tRooms('searchPlaceholder')}
          className="w-[34px] h-[34px] rounded-full bg-[#F2F2F2] p-2 text-black hover:bg-[#F2F2F2]"
        >
          <Search size={18} strokeWidth={2.5} />
        </Button>
      </div>

      {isMobileSearchOpen && (
        <div className="lg:hidden fixed top-[64px] left-0 right-0 z-30 bg-bg-primary px-8 py-3 border-b border-gray-200">
          <SearchInput
            placeholder={tRooms('searchPlaceholder')}
            className="h-9 rounded-full text-[12px]"
          />
        </div>
      )}

      <div data-tour="rooms-stats" className="shrink-0 animate-in fade-in slide-in-from-top-4 duration-300">
        <h2 className="lg:hidden text-[14px] text-center leading-5 font-medium text-black mb-4">
          {tRooms('overview')}
        </h2>
        <RoomsStats stats={statsData} isLoading={isStatsLoading} />
      </div>

      <section className="bg-transparent lg:bg-card p-0 lg:p-6 rounded-none lg:rounded-[24px] border-0 lg:border lg:border-border/50 flex-1 flex flex-col shadow-none lg:shadow-xs min-h-0 overflow-visible lg:overflow-y-auto">
        <div className="flex flex-col shrink-0">
          <div className="flex items-center justify-end lg:hidden mb-8">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setIsFilterOpen(true)}
              aria-label={tCommon('filter')}
              className="w-7.5 h-7.5 rounded-[8px] bg-secondary p-1.25 text-foreground shadow-sm hover:bg-neutral-200/80 dark:hover:bg-secondary/80 cursor-pointer transition-colors"
            >
              <ListFilter size={20} strokeWidth={2.4} />
            </Button>
          </div>

          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base lg:text-lg font-semibold tracking-tight text-foreground font-sans">
              {tRooms('roomListing')}
            </h2>
            <button
              type="button"
              onClick={handleRefresh}
              className="w-7 h-7 rounded-full border border-muted-foreground/40 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/60 transition-colors cursor-pointer bg-transparent outline-none focus:outline-none"
              aria-label={tCommon('refresh')}
            >
              <RefreshCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="hidden lg:flex flex-wrap items-center justify-between gap-3 mb-6 w-full">
            <div data-tour="rooms-search" className="w-full lg:flex-1 lg:max-w-xl">
              <SearchInput
                placeholder={tRooms('searchPlaceholder')}
                containerClassName="w-full"
                className="h-10 rounded-full text-sm"
              />
            </div>

            <div data-tour="rooms-filters" className="flex items-center gap-3 w-full lg:w-auto lg:ml-auto">
              <Select
                value={filters.type || 'ALL'}
                onValueChange={(val) => {
                  handleApplyFilters({
                    ...filters,
                    type: val === 'ALL' ? '' : (val as RoomType),
                  });
                }}
              >
                <SelectTrigger aria-label={tRooms('roomType')} className="!h-10 w-44 bg-card border-border rounded-full text-xs font-medium text-foreground justify-center gap-2 hover:bg-secondary/50">
                  <SelectValue placeholder={tRooms('roomType')} />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-popover-foreground">
                  <SelectItem value="ALL">{tRooms('allRoomTypes')}</SelectItem>
                  {ROOM_TYPES_LIST.map((type) => (
                    <SelectItem key={type} value={type}>
                      {formatRoomType(type, tEnums)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filters.status || 'ALL'}
                onValueChange={(val) => {
                  handleApplyFilters({
                    ...filters,
                    status: val === 'ALL' ? '' : (val as RoomStatus),
                  });
                }}
              >
                <SelectTrigger aria-label={tCommon('status')} className="!h-10 w-44 bg-card border-border rounded-full text-xs font-medium text-foreground justify-center gap-2 hover:bg-secondary/50">
                  <SelectValue placeholder={tCommon('status')} />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-popover-foreground">
                  <SelectItem value="ALL">{tRooms('allStatuses')}</SelectItem>
                  {ROOM_STATUSES_LIST.map((status) => (
                    <SelectItem key={status} value={status}>
                      {formatRoomStatus(status, tEnums)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <button
                data-tour="rooms-add-btn"
                type="button"
                onClick={handleOpenCreate}
                className="flex items-center justify-center gap-2 px-5 h-10 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm rounded-full transition-all duration-150 active:scale-[0.97] border border-transparent cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
              >
                <Plus size={16} strokeWidth={2.5} className="text-primary-foreground shrink-0" />
                <span>{tRooms('addRoom')}</span>
              </button>
            </div>
          </div>
        </div>

        {isTableLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-muted-foreground font-semibold border-t-[1.5px] border-border/50">
            <span className="animate-pulse">{tRooms('loadingRooms')}</span>
          </div>
        ) : (
          <div data-tour="rooms-table" className="flex-1 min-h-0 flex flex-col">
            <RoomsTable
              rooms={rawRooms}
              page={urlPage}
              limit={limit}
              total={totalRooms}
              onPageChange={(newPage) => {
                const params = new URLSearchParams(searchParams.toString());
                params.set('page', newPage.toString());
                router.replace(`${pathname}?${params.toString()}`, { scroll: false });
              }}
              onLimitChange={setLimit}
              onEditClick={handleOpenEdit}
              onDeactivateClick={handleDeactivate}
            />
          </div>
        )}

        <div ref={mobileLoadMoreRef} className="lg:hidden h-10 flex items-center justify-center">
          {isTableFetching && !isTableLoading && hasMoreMobileRooms && (
            <span className="text-[10px] font-medium text-muted-foreground animate-pulse">
              {tRooms('loadingRooms')}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          aria-label={tRooms('addRoom')}
          className="lg:hidden fixed right-8.75 bottom-8 z-30 w-12.5 h-12.5 rounded-small bg-primary hover:bg-primary-hover text-primary-foreground flex items-center justify-center p-3.25 shadow-sm transition active:scale-95 cursor-pointer"
        >
          <Plus size={24} strokeWidth={2.4} />
        </button>

        {(activeView === 'CREATE' || activeView === 'EDIT') && (
          <RoomForm
            key={selectedRoom?.id ?? activeView}
            mode={activeView}
            initialData={selectedRoom}
            onClose={handleCloseForm}
          />
        )}
      </section>

      <RoomsFilterModal
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        initialFilters={filters}
        onApply={handleApplyFilters}
      />

      <AlertDialog open={deactivateConfirmOpen} onOpenChange={setDeactivateConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tRooms('deleteRoomTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {tRooms('deleteRoomDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon('cancel')}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleConfirmDeactivate}>
              {tCommon('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function RoomsPage() {
  const tRooms = useTranslations('Rooms');
  return (
    <React.Suspense fallback={<div className="p-8 text-muted-foreground animate-pulse font-semibold">{tRooms('loadingRooms')}</div>}>
      <RoomsPageContent />
    </React.Suspense>
  );
}