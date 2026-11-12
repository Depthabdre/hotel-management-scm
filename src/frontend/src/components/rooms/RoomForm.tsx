// frontend/src/components/rooms/RoomForm.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { Room, CreateRoomPayload, UpdateRoomPayload, RoomStatus } from '@/types/rooms';
import { RoomTypeItem } from '@/types/room-types';
import { roomSchema, ROOM_STATUSES } from '@/lib/validations/room';
import { FormAlert } from '@/components/ui/FormAlert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCreateRoomMutation, useUpdateRoomMutation } from '@/hooks/rooms/useRooms';
import { useRoomTypesQuery } from '@/hooks/rooms/useRoomTypes';
import { useToastStore } from '@/store/toast.store';
import { Users, Loader2 } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { formatRoomStatus, formatCurrency } from '@/lib/i18n/formatters';
import { AmenityCombobox } from './AmenityCombobox';

interface RoomFormProps {
  mode: 'CREATE' | 'EDIT';
  initialData?: Room | null;
  onClose: () => void;
}

export function RoomForm({ mode, initialData, onClose }: RoomFormProps) {
  const tRooms = useTranslations('Rooms');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');
  const locale = useLocale();
  const addToast = useToastStore((state) => state.addToast);

  const createMutation = useCreateRoomMutation();
  const updateMutation = useUpdateRoomMutation();
  const isPending = createMutation.isPending || updateMutation.isPending;

  // Query dynamic room types from backend
  const { data: roomTypesData, isLoading: isLoadingTypes } = useRoomTypesQuery({ includeInactive: false });
  const roomTypes: RoomTypeItem[] = React.useMemo(() => roomTypesData?.data || [], [roomTypesData?.data]);

  // Local error state
  const [visibleError, setVisibleError] = useState<Error | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!visibleError) return;
    const timer = setTimeout(() => {
      setVisibleError(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [visibleError]);

  const [formData, setFormData] = useState<CreateRoomPayload>(() => {
    if (mode === 'EDIT' && initialData) {
      const typeId =
        initialData.roomTypeId ||
        (typeof initialData.type === 'object' && initialData.type !== null ? initialData.type.id : 0) ||
        0;
      const initialAmenities = (initialData.amenities || [])
        .map((a) =>
          typeof a === 'object' && a !== null
            ? (a as { label?: string; key?: string }).label || (a as { label?: string; key?: string }).key || ''
            : String(a)
        )
        .filter(Boolean);

      return {
        number: initialData.number,
        floor: initialData.floor,
        roomTypeId: typeId,
        basePrice: initialData.basePrice || initialData.baseRate || '',
        amenities: initialAmenities,
        status: initialData.status || 'AVAILABLE',
      };
    }
    return {
      number: '',
      floor: 1,
      roomTypeId: 0,
      basePrice: '',
      amenities: [],
      status: 'AVAILABLE',
    };
  });

  // Find currently selected RoomType object for preview
  const selectedRoomType =
    roomTypes.find((rt) => rt.id === Number(formData.roomTypeId)) ||
    (typeof initialData?.type === 'object' && initialData?.type !== null ? initialData.type : null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (visibleError) setVisibleError(null);
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'floor' ? (value === '' ? '' : Number(value)) : value,
    }));
  };

  const handleTypeChange = (value: string) => {
    if (visibleError) setVisibleError(null);
    if (fieldErrors.roomTypeId) {
      setFieldErrors((prev) => ({ ...prev, roomTypeId: '' }));
    }
    const chosenType = roomTypes.find((rt) => rt.id === Number(value));
    setFormData((prev) => ({
      ...prev,
      roomTypeId: Number(value),
      // If basePrice is not yet entered and the room type has a fromPrice, suggest it
      basePrice: prev.basePrice === '' && chosenType?.fromPrice ? chosenType.fromPrice : prev.basePrice,
    }));
  };

  const handleStatusChange = (value: string) => {
    if (visibleError) setVisibleError(null);
    if (fieldErrors.status) {
      setFieldErrors((prev) => ({ ...prev, status: '' }));
    }
    setFormData((prev) => ({
      ...prev,
      status: value as RoomStatus,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Zod Validation against backend-aligned schema
    const validationResult = roomSchema.safeParse({
      number: formData.number.trim(),
      floor: Number(formData.floor),
      roomTypeId: Number(formData.roomTypeId),
      basePrice: formData.basePrice === '' ? undefined : Number(formData.basePrice),
      amenities: formData.amenities || [],
      status: formData.status,
    });

    if (!validationResult.success) {
      const formattedErrors: Record<string, string> = {};
      validationResult.error.issues.forEach((issue) => {
        const fieldName = issue.path[0] as string;
        if (fieldName && !formattedErrors[fieldName]) {
          formattedErrors[fieldName] = issue.message;
        }
      });
      setFieldErrors(formattedErrors);
      return;
    }

    const payload: CreateRoomPayload = {
      number: formData.number.trim(),
      floor: Number(formData.floor),
      roomTypeId: Number(formData.roomTypeId),
      basePrice: Number(formData.basePrice),
      amenities: formData.amenities || [],
      status: formData.status,
    };

    try {
      if (mode === 'CREATE') {
        await createMutation.mutateAsync(payload);
        addToast(tRooms('roomCreatedSuccess'), 'success');
      } else if (mode === 'EDIT' && initialData) {
        await updateMutation.mutateAsync({
          id: initialData.id,
          payload: payload as UpdateRoomPayload,
        });
        addToast(tRooms('roomUpdatedSuccess'), 'success');
      }
      onClose();
    } catch (err: unknown) {
      const errorObj = err as {
        response?: {
          data?: {
            code?: string;
            message?: string;
            errors?: Array<{ field: string; message: string }>;
          };
        };
        message?: string;
      };

      const serverErrors = errorObj?.response?.data?.errors;
      if (Array.isArray(serverErrors) && serverErrors.length > 0) {
        const errorsMap: Record<string, string> = {};
        serverErrors.forEach((e) => {
          if (e.field) {
            errorsMap[e.field] = e.message;
          }
        });
        setFieldErrors((prev) => ({ ...prev, ...errorsMap }));
      }

      const serverCode = errorObj?.response?.data?.code;
      if (serverCode === 'ROOM_ALREADY_EXISTS' || serverCode === 'ROOM_NUMBER_ALREADY_EXISTS') {
        setFieldErrors((prev) => ({
          ...prev,
          number: 'A room with this number already exists',
        }));
      }

      const resolvedError =
        err instanceof Error
          ? err
          : new Error(errorObj?.response?.data?.message || 'An unexpected error occurred.');
      setVisibleError(resolvedError);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      {/* Self-Dismissing Local Error Snackbar */}
      {visibleError && (
        <div className="fixed bottom-8 right-8 z-[9999] w-[calc(100vw-64px)] md:w-[380px] shadow-xl animate-in fade-in slide-in-from-bottom-5 duration-300">
          <FormAlert error={visibleError} />
        </div>
      )}

      <div className="relative w-full max-w-[540px] bg-card border border-border text-foreground rounded-[24px] p-6 shadow-2xl overflow-y-auto max-h-[90vh] animate-in zoom-in-95 duration-200">
        <div className="mb-4">
          <h2 className="text-[18px] font-semibold text-foreground leading-tight">
            {mode === 'CREATE' ? tRooms('addNewRoom') : tRooms('editRoomTitle', { number: initialData?.number ?? '' })}
          </h2>
          <p className="text-[12px] text-muted-foreground mt-1 font-normal">
            {tRooms('fillRoomDetails')}
          </p>
        </div>

        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Row 1: Room Number & Room Floor */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-foreground">
                {tRooms('roomNumber')} <span className="text-red-500">*</span>
              </label>
              <Input
                type="text"
                name="number"
                value={formData.number}
                onChange={handleInputChange}
                placeholder={tRooms('roomNumberPlaceholder')}
                className={`h-[42px] px-3.5 rounded-[24px] text-[14px] bg-white dark:bg-card border placeholder:text-muted-foreground text-foreground ${
                  fieldErrors.number ? 'border-red-500 bg-red-50/10' : 'border-border'
                }`}
              />
              {fieldErrors.number && (
                <span className="text-[10px] text-red-500 font-medium">{fieldErrors.number}</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-foreground">
                {tRooms('roomFloor')} <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                name="floor"
                min="1"
                value={formData.floor}
                onChange={handleInputChange}
                placeholder={tRooms('roomFloorPlaceholder')}
                className={`h-[42px] px-3.5 rounded-[24px] text-[14px] bg-white dark:bg-card border placeholder:text-muted-foreground text-foreground ${
                  fieldErrors.floor ? 'border-red-500 bg-red-50/10' : 'border-border'
                }`}
              />
              {fieldErrors.floor && (
                <span className="text-[10px] text-red-500 font-medium">{fieldErrors.floor}</span>
              )}
            </div>
          </div>

          {/* Row 2: Room Type Selection & Base Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-foreground">
                {tRooms('roomType')} <span className="text-red-500">*</span>
              </label>
              <Select
                value={formData.roomTypeId ? String(formData.roomTypeId) : ''}
                onValueChange={handleTypeChange}
                disabled={isLoadingTypes}
              >
                <SelectTrigger
                  className={`w-full !h-[42px] px-3.5 rounded-[24px] text-[14px] bg-white dark:bg-card border text-foreground ${
                    fieldErrors.roomTypeId ? 'border-red-500 bg-red-50/10' : 'border-border'
                  }`}
                >
                  <SelectValue placeholder={isLoadingTypes ? tCommon('loading') : tRooms('roomType')} />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-popover-foreground">
                  {roomTypes.map((rt) => (
                    <SelectItem key={rt.id} value={String(rt.id)} className="text-[13px] cursor-pointer">
                      <span className="font-medium">{rt.name}</span>
                      {rt.fromPrice ? (
                        <span className="ml-2 text-xs text-muted-foreground">(From {formatCurrency(rt.fromPrice, locale)})</span>
                      ) : (
                        <span className="ml-2 text-xs text-muted-foreground">({tRooms('noRoomsAssigned') || 'No rooms yet'})</span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.roomTypeId && (
                <span className="text-[10px] text-red-500 font-medium">{fieldErrors.roomTypeId}</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-foreground">
                {tRooms('roomPrice')} <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                min="0"
                step="0.01"
                name="basePrice"
                value={formData.basePrice}
                onChange={handleInputChange}
                placeholder={tRooms('roomPricePlaceholder') || 'e.g. 2500'}
                className={`h-[42px] px-3.5 rounded-[24px] text-[14px] bg-white dark:bg-card border placeholder:text-muted-foreground text-foreground ${
                  fieldErrors.basePrice ? 'border-red-500 bg-red-50/10' : 'border-border'
                }`}
              />
              {fieldErrors.basePrice && (
                <span className="text-[10px] text-red-500 font-medium">{fieldErrors.basePrice}</span>
              )}
            </div>
          </div>

          {/* Room Type Details Preview Card */}
          {selectedRoomType && (
            <div className="p-3 rounded-xl bg-secondary/35 dark:bg-card/90 border border-border text-foreground flex flex-col gap-2.5 shadow-2xs animate-in fade-in duration-200">
              {/* Top Row: Capacity & Code Badges (Left) + From Price (Right) */}
              <div className="flex items-center justify-between gap-2.5 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-background border border-border/80 text-[11px] font-normal text-foreground shadow-2xs">
                    <Users size={12} className="text-muted-foreground shrink-0" />
                    <span>{tRooms('roomCapacity')}: {selectedRoomType.capacity}</span>
                  </div>
                  {selectedRoomType.code && (
                    <span className="px-2 py-0.5 rounded-full bg-background border border-border/80 text-[10px] font-mono font-normal text-muted-foreground uppercase shadow-2xs">
                      {selectedRoomType.code}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-1 shrink-0">
                  <span className="text-xs sm:text-sm font-medium text-foreground font-poppins tracking-tight">
                    {selectedRoomType.fromPrice
                      ? `From ${formatCurrency(selectedRoomType.fromPrice, locale)}`
                      : (selectedRoomType.basePrice ? formatCurrency(selectedRoomType.basePrice, locale) : (tRooms('noRoomsAssigned') || 'No rooms yet'))}
                  </span>
                  {(selectedRoomType.fromPrice || selectedRoomType.basePrice) && (
                    <span className="text-[10px] font-normal text-muted-foreground">
                      / {tRooms('night')}
                    </span>
                  )}
                </div>
              </div>

              {/* Description Row */}
              {selectedRoomType.description && (
                <p className="text-[11px] text-foreground/85 dark:text-foreground/80 leading-relaxed bg-background/60 dark:bg-background/40 rounded-lg p-2 border border-border/60 font-normal">
                  {selectedRoomType.description}
                </p>
              )}
            </div>
          )}

          {/* Row 3: Room Amenities Picker */}
          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="flex items-center justify-between">
              <label className="text-[12px] font-medium text-foreground">
                {tRooms('amenities')}
              </label>
              <span className="text-[11px] text-muted-foreground">
                {formData.amenities && formData.amenities.length > 0
                  ? `${formData.amenities.length} selected`
                  : 'Optional'}
              </span>
            </div>
            <AmenityCombobox
              selectedAmenities={formData.amenities || []}
              onChange={(newAmenities) => {
                if (visibleError) setVisibleError(null);
                setFormData((prev) => ({ ...prev, amenities: newAmenities }));
              }}
            />
          </div>

          {/* Row 3: Status (Only when in EDIT mode) */}
          {mode === 'EDIT' && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-foreground">
                {tCommon('status')} <span className="text-red-500">*</span>
              </label>
              <Select value={formData.status} onValueChange={handleStatusChange}>
                <SelectTrigger
                  className={`w-full !h-[42px] px-3.5 rounded-[24px] text-[14px] bg-white dark:bg-card border text-foreground ${
                    fieldErrors.status ? 'border-red-500 bg-red-50/10' : 'border-border'
                  }`}
                >
                  <SelectValue placeholder={tCommon('status')} />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-popover-foreground">
                  {ROOM_STATUSES.map((status) => (
                    <SelectItem key={status} value={status} className="text-[13px] cursor-pointer">
                      {formatRoomStatus(status, tEnums)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.status && (
                <span className="text-[10px] text-red-500 font-medium">{fieldErrors.status}</span>
              )}
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex justify-end gap-3 mt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={isPending}
              className="w-[120px] sm:w-[140px] h-[40px] bg-secondary hover:bg-neutral-200/90 dark:hover:bg-secondary/70 border-0 text-foreground font-medium text-[14px] rounded-[24px] cursor-pointer transition-colors"
            >
              {tCommon('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="w-[130px] sm:w-[150px] h-[40px] bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-[14px] rounded-[24px] cursor-pointer transition-all border border-transparent shadow-xs"
            >
              {isPending ? (
                <Loader2 size={16} className="animate-spin mr-2" />
              ) : mode === 'CREATE' ? (
                tRooms('addRoom')
              ) : (
                tCommon('save')
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
