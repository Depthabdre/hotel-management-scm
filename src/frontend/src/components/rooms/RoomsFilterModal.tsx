// frontend/src/components/rooms/RoomsFilterModal.tsx
'use client';

import React, { useState } from 'react';
import { RoomStatus, RoomType } from '@/types/rooms';
import { X } from 'lucide-react';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { useTranslations } from 'next-intl';
import { formatRoomStatus, formatRoomType } from '@/lib/i18n/formatters';

interface FilterState {
  status?: RoomStatus | '';
  type?: RoomType | '';
  includeInactive: boolean;
}

interface RoomsFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFilters: FilterState;
  onApply: (filters: FilterState) => void;
}

export function RoomsFilterModal({ isOpen, onClose, initialFilters, onApply }: RoomsFilterModalProps) {
  const [localFilters, setLocalFilters] = useState<FilterState>(initialFilters);
  const tRooms = useTranslations('Rooms');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');

  if (!isOpen) return null;

  const handleSelectStatus = (status: RoomStatus | '') => {
    setLocalFilters((prev) => ({ 
      ...prev, 
      status: prev.status === status ? '' : status 
    }));
  };

  const handleSelectType = (type: RoomType | '') => {
    setLocalFilters((prev) => ({ 
      ...prev, 
      type: prev.type === type ? '' : type 
    }));
  };

  const handleToggleInactive = () => {
    setLocalFilters((prev) => ({ 
      ...prev, 
      includeInactive: !prev.includeInactive 
    }));
  };

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  const statuses: { value: RoomStatus; badgeClass: string }[] = [
    { value: 'AVAILABLE', badgeClass: 'bg-green-200 border-green-400 text-txt-primary dark:bg-emerald-950/50 dark:border-emerald-700/60 dark:text-emerald-300' },
    { value: 'MAINTENANCE', badgeClass: 'bg-yellow-200 border-yellow-400 text-txt-primary dark:bg-amber-950/50 dark:border-amber-700/60 dark:text-amber-300' },
    { value: 'OCCUPIED', badgeClass: 'bg-violet-200 border-violet-400 text-txt-primary dark:bg-purple-950/50 dark:border-purple-700/60 dark:text-purple-300' },
    { value: 'OUT_OF_ORDER', badgeClass: 'bg-red-200 border-red-400 text-txt-primary dark:bg-rose-950/50 dark:border-rose-700/60 dark:text-rose-300' },
    { value: 'CLEANING', badgeClass: 'bg-blue-200 border-blue-400 text-txt-primary dark:bg-blue-950/50 dark:border-blue-700/60 dark:text-blue-300' },
  ];

  const types: RoomType[] = ['DELUXE', 'SINGLE', 'DOUBLE', 'SUITE', 'STANDARD'];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 backdrop-blur-xs flex items-start justify-center pt-[10vh] px-[1.25rem] pb-[1.25rem] animate-fade-in">
      <Card className="w-full max-w-[480px] bg-card text-card-foreground rounded-[1.5rem] shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-border">
        
        {/* Card Header */}
        <CardHeader className="flex flex-row justify-between items-start pt-5 pb-4 mx-5 border-b border-border">
          <div className="flex flex-col space-y-1">
            <CardTitle className="text-lg font-bold text-foreground">
              {tRooms('filterModalTitle')}
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground font-medium">
              {tRooms('filterModalDesc')}
            </CardDescription>
          </div>
          
          <CardAction className="m-0">
            <button 
              onClick={onClose} 
              className="p-1.5 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors pointer-events-auto -mt-1 -mr-1 outline-none cursor-pointer"
              aria-label={tCommon('close')}
            >
              <X className="w-5 h-5" />
            </button>
          </CardAction>
        </CardHeader>

        {/* Card Content */}
        <CardContent className="px-6 py-5 flex flex-col gap-5">
          
          {/* Status Group */}
          <div>
            <h4 className="text-xs font-bold text-foreground uppercase tracking-wider mb-3">{tCommon('status')}</h4>
            <div className="flex flex-col gap-2.5 pl-1">
              {statuses.map((item) => {
                const isSelected = localFilters.status === item.value;
                return (
                  <button
                    key={item.value}
                    onClick={() => handleSelectStatus(item.value)}
                    className="flex items-center gap-4 text-left group w-full pointer-events-auto outline-none cursor-pointer"
                  >
                    <span className={`w-[18px] h-[18px] rounded-full border flex items-center justify-center transition-all shrink-0 ${
                      isSelected ? 'border-primary bg-primary/20' : 'border-border group-hover:border-foreground/60'
                    }`}>
                      {isSelected && <span className="w-2 h-2 rounded-full bg-primary" />}
                    </span>
                    <span className={`w-36 py-1 text-xs font-medium rounded-full border text-center ${item.badgeClass}`}>
                      {formatRoomStatus(item.value, tEnums)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Room Type Group */}
          <div className="pt-1 border-t border-border/40">
            <h4 className="text-xs font-bold text-foreground uppercase tracking-wider mb-3 pt-3">{tRooms('roomType')}</h4>
            <div className="flex flex-col gap-2.5 pl-1">
              {types.map((typeValue) => {
                const isSelected = localFilters.type === typeValue;
                return (
                  <button
                    key={typeValue}
                    onClick={() => handleSelectType(typeValue)}
                    className="flex items-center gap-4 text-left group w-full pointer-events-auto outline-none cursor-pointer"
                  >
                    <span className={`w-[18px] h-[18px] rounded-full border flex items-center justify-center transition-all shrink-0 ${
                      isSelected ? 'border-primary bg-primary/20' : 'border-border group-hover:border-foreground/60'
                    }`}>
                      {isSelected && <span className="w-2 h-2 rounded-full bg-primary" />}
                    </span>
                    <span className="text-xs font-medium text-foreground">
                      {formatRoomType(typeValue, tEnums)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Deactivated Switch */}
          <div className="pt-1 border-t border-border/40">
            <button
              onClick={handleToggleInactive}
              className="flex items-center gap-4 text-left group w-full pointer-events-auto pl-1 pt-3 outline-none cursor-pointer"
            >
              <span className={`w-[18px] h-[18px] rounded-full border flex items-center justify-center transition-all shrink-0 ${
                localFilters.includeInactive ? 'border-primary bg-primary/20' : 'border-border group-hover:border-foreground/60'
              }`}>
                {localFilters.includeInactive && <span className="w-2 h-2 rounded-full bg-primary" />}
              </span>
              <span className="text-xs font-medium text-foreground">
                {tRooms('includeInactive')}
              </span>
            </button>
          </div>

        </CardContent>

        {/* Card Footer */}
        <CardFooter className="flex justify-end gap-3 px-6 pb-5 pt-2 border-t border-border/40">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="px-6 h-10 bg-secondary hover:bg-secondary-hover text-foreground border border-border rounded-full text-xs font-semibold cursor-pointer transition-colors"
          >
            {tCommon('cancel')}
          </Button>
          <Button
            onClick={handleApply}
            className="px-8 h-10 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-xs rounded-full transition-all active:scale-[0.98] cursor-pointer shadow-xs"
          >
            {tCommon('apply')}
          </Button>
        </CardFooter>

      </Card>
    </div>
  );
}