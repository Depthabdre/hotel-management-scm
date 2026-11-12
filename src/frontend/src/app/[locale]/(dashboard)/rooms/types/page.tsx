// frontend/src/app/[locale]/(dashboard)/rooms/types/page.tsx
'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Plus, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useInfiniteRoomTypesQuery } from '@/hooks/rooms/useRoomTypes';
import { RoomTypeItem } from '@/types/room-types';
import { RoomTypeCard } from '@/components/rooms/RoomTypeCard';
import { RoomTypeFormModal } from '@/components/rooms/RoomTypeFormModal';

function RoomTypesPageContent() {
  const t = useTranslations('RoomTypes');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'CREATE' | 'EDIT'>('CREATE');
  const [selectedRoomType, setSelectedRoomType] = useState<RoomTypeItem | null>(null);

  // Infinite Scroll Query
  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteRoomTypesQuery({
    includeInactive: true,
  });

  const roomTypesList = data?.pages.flatMap((page) => page.data) || [];

  // IntersectionObserver Sentinel for Infinite Scroll
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!loadMoreRef.current || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchNextPage();
        }
      },
      { rootMargin: '200px' }
    );

    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleOpenCreate = () => {
    setModalMode('CREATE');
    setSelectedRoomType(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (roomType: RoomTypeItem) => {
    setModalMode('EDIT');
    setSelectedRoomType(roomType);
    setIsModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-6 lg:h-full pb-8 lg:overflow-y-auto lg:px-2 font-sans scrollbar-hide">
      {/* Unified Main White Card Container holding everything */}
      <section className="bg-white dark:bg-card p-5 sm:p-6 lg:p-7 rounded-2xl border border-border/70 shadow-md flex flex-col gap-6 w-full font-poppins">
        {/* Sticky Top Header (2-Row Layout, No Bottom Border) */}
        <div className="sticky top-0 z-20 bg-white/95 dark:bg-card/95 backdrop-blur-md -mx-5 -mt-5 px-5 pt-5 pb-2 sm:-mx-6 sm:-mt-6 sm:px-6 sm:pt-6 sm:pb-2 lg:-mx-7 lg:-mt-7 lg:px-7 lg:pt-7 lg:pb-2 rounded-t-2xl flex flex-col gap-3 transition-all">
          {/* Row 1: Title */}
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-normal text-foreground font-poppins">
              {t('title')}
            </h1>
          </div>

          {/* Row 2: Add Button */}
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 h-10 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-xs sm:text-sm rounded-full transition-all duration-150 active:scale-[0.97] cursor-pointer shadow-xs shrink-0"
            >
              <Plus size={16} strokeWidth={2.5} className="text-primary-foreground shrink-0" />
              <span>{t('addRoomType')}</span>
            </button>
          </div>
        </div>

        {/* List of Room Types / Loading / Empty State */}
        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-muted-foreground font-medium text-sm">
            <span className="animate-pulse">{t('loading')}</span>
          </div>
        ) : roomTypesList.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 border border-dashed border-border rounded-2xl p-8 text-center text-muted-foreground">
            <p className="font-semibold text-foreground text-base mb-1">{t('noRoomTypesFound')}</p>
            <p className="text-xs max-w-sm mb-4 text-muted-foreground">
              Get started by adding your first room type with pricing, amenities, and photos.
            </p>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 px-5 h-9 bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold rounded-full cursor-pointer transition-colors"
            >
              <Plus size={14} />
              <span>{t('addRoomType')}</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4 w-full">
            {roomTypesList.map((roomType) => (
              <RoomTypeCard
                key={roomType.id}
                roomType={roomType}
                onEdit={handleOpenEdit}
              />
            ))}

            {/* Sentinel for Infinite Scroll Lazy Loading */}
            <div ref={loadMoreRef} className="w-full py-2 flex items-center justify-center min-h-[24px]">
              {isFetchingNextPage && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
                  <Loader2 size={14} className="animate-spin text-primary" />
                  <span>{t('loading')}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Add / Edit Form Modal */}
      {isModalOpen && (
        <RoomTypeFormModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedRoomType(null);
          }}
          mode={modalMode}
          initialData={selectedRoomType}
        />
      )}
    </div>
  );
}

export default function RoomTypesPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-muted-foreground animate-pulse font-semibold">Loading Room Types…</div>}>
      <RoomTypesPageContent />
    </React.Suspense>
  );
}
