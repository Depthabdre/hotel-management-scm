// frontend/src/components/rooms/RoomTypeFormModal.tsx
'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { ImagePlus, X, Loader2, AlertCircle } from 'lucide-react';
import { RoomTypeItem, RoomTypeImage } from '@/types/room-types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  useCreateRoomTypeMutation,
  useUpdateRoomTypeMutation,
  useUploadRoomTypeImageMutation,
} from '@/hooks/rooms/useRoomTypes';
import { useToastStore } from '@/store/toast.store';
import { useTranslations } from 'next-intl';

interface RoomTypeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'CREATE' | 'EDIT';
  initialData?: RoomTypeItem | null;
}

export function RoomTypeFormModal({
  isOpen,
  onClose,
  mode,
  initialData,
}: RoomTypeFormModalProps) {
  const t = useTranslations('RoomTypes');
  const tCommon = useTranslations('Common');
  const addToast = useToastStore((state) => state.addToast);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState<number | string>(2);
  const [description, setDescription] = useState('');
  const [active, setActive] = useState<boolean>(true);
  const [images, setImages] = useState<RoomTypeImage[]>([]);
  const [coverImage, setCoverImage] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const createMutation = useCreateRoomTypeMutation();
  const updateMutation = useUpdateRoomTypeMutation();
  const uploadMutation = useUploadRoomTypeImageMutation();

  // Populate data in EDIT mode
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (mode === 'EDIT' && initialData) {
      setName(initialData.name || '');
      setCapacity(initialData.capacity || 2);
      setDescription(initialData.description || '');
      setActive(initialData.active !== undefined ? initialData.active : true);
      setImages(initialData.images || []);
      setCoverImage(initialData.coverImage || initialData.images?.[0]?.url || '');
    } else if (mode === 'CREATE') {
      setName('');
      setCapacity(2);
      setDescription('');
      setActive(true);
      setImages([]);
      setCoverImage('');
    }
    setErrors({});
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [mode, initialData, isOpen]);

  if (!isOpen) return null;

  // File Upload Handlers
  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const newImages: RoomTypeImage[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const res = await uploadMutation.mutateAsync(file);
        const url = res.data.url;
        const isFirst = images.length === 0 && newImages.length === 0;

        newImages.push({
          id: `img-${Date.now()}-${i}`,
          url,
          isCover: isFirst,
        });

        if (isFirst) {
          setCoverImage(url);
        }
      } catch (err) {
        console.error('Failed to upload file', err);
      }
    }

    setImages((prev) => [...prev, ...newImages]);
    setIsUploading(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    handleFilesSelected(e.dataTransfer.files);
  };

  const handleSelectCover = (url: string) => {
    setCoverImage(url);
    setImages((prev) =>
      prev.map((img) => ({
        ...img,
        isCover: img.url === url,
      }))
    );
  };

  const handleRemoveImage = (index: number) => {
    const target = images[index];
    let updated = images.filter((_, idx) => idx !== index);

    if (target.url === coverImage) {
      const nextCover = updated[0]?.url || '';
      setCoverImage(nextCover);
      if (updated[0]) {
        updated = updated.map((img, idx) => (idx === 0 ? { ...img, isCover: true } : img));
      }
    }
    setImages(updated);
  };

  // Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = 'Room Type Name is required';
    if (!capacity || Number(capacity) < 1) newErrors.capacity = 'Capacity must be at least 1';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      const payload = {
        name: name.trim(),
        capacity: Number(capacity),
        description: description.trim() || undefined,
        coverImage: coverImage || undefined,
        images: images.map((img) => ({
          url: img.url,
          caption: img.caption || undefined,
          isCover: img.isCover || img.url === coverImage,
        })),
        active,
      };

      if (mode === 'CREATE') {
        await createMutation.mutateAsync(payload);
        addToast(t('createSuccess'), 'success');
      } else if (mode === 'EDIT' && initialData) {
        await updateMutation.mutateAsync({ id: initialData.id, payload });
        addToast(t('updateSuccess'), 'success');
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
        const fieldErrors: Record<string, string> = {};
        serverErrors.forEach((e) => {
          if (e.field) {
            fieldErrors[e.field] = e.message;
          }
        });
        setErrors(fieldErrors);
      }

      const serverCode = errorObj?.response?.data?.code;
      if (serverCode === 'ROOM_TYPE_ALREADY_EXISTS') {
        setErrors((prev) => ({
          ...prev,
          name: 'A room type with this name or code already exists',
        }));
      }

      const msg =
        errorObj?.response?.data?.message ||
        errorObj?.message ||
        'An error occurred. Please try again.';
      addToast(msg, 'error');
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl lg:max-w-3xl bg-card border border-border text-foreground rounded-[24px] p-4 sm:p-6 shadow-2xl overflow-y-auto max-h-[88vh] flex flex-col gap-3.5 font-poppins min-w-0">
        {/* Modal Header */}
        <div className="mb-0.5">
          <h2 className="text-base sm:text-lg font-bold text-foreground leading-tight">
            {mode === 'CREATE' ? t('addNewRoomType') : t('editRoomType')}
          </h2>
          <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5 font-normal">
            {t('fillDetails')}
          </p>
        </div>

        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-3.5 min-w-0 w-full max-w-full">
          {/* Top Columns: Name and Capacity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
            {/* Room Type Name */}
            <div className="flex flex-col gap-1 min-w-0">
              <label className="text-[11px] sm:text-xs font-medium text-foreground flex items-center gap-1">
                <span>{t('roomTypeName')}</span>
                <span className="text-red-500">*</span>
              </label>
              <Input
                type="text"
                placeholder={t('roomTypeNamePlaceholder')}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
                }}
                className={`h-[38px] px-3 rounded-[24px] text-xs sm:text-[13px] bg-white dark:bg-card border placeholder:text-muted-foreground text-foreground ${
                  errors.name ? 'border-red-500 bg-red-50/10' : 'border-border'
                }`}
              />
              {errors.name && <span className="text-[10px] text-red-500 font-medium">{errors.name}</span>}
            </div>

            {/* Room Capacity */}
            <div className="flex flex-col gap-1 min-w-0">
              <label className="text-[11px] sm:text-xs font-medium text-foreground flex items-center gap-1">
                <span>{t('roomCapacity')}</span>
                <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                min="1"
                placeholder={t('roomCapacityPlaceholder')}
                value={capacity}
                onChange={(e) => {
                  setCapacity(e.target.value);
                  if (errors.capacity) setErrors((prev) => ({ ...prev, capacity: '' }));
                }}
                className={`h-[38px] px-3 rounded-[24px] text-xs sm:text-[13px] bg-white dark:bg-card border placeholder:text-muted-foreground text-foreground ${
                  errors.capacity ? 'border-red-500 bg-red-50/10' : 'border-border'
                }`}
              />
              {errors.capacity && <span className="text-[10px] text-red-500 font-medium">{errors.capacity}</span>}
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1 min-w-0">
            <label className="text-[11px] sm:text-xs font-medium text-foreground flex items-center gap-1">
              <span>{t('roomDescription')}</span>
              <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={2}
              placeholder={t('roomDescriptionPlaceholder')}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description) setErrors((prev) => ({ ...prev, description: '' }));
              }}
              className={`w-full h-[70px] p-2.5 rounded-[18px] text-xs sm:text-[13px] bg-white dark:bg-card border outline-none transition resize-none placeholder:text-muted-foreground text-foreground ${
                errors.description ? 'border-red-500 bg-red-50/10' : 'border-border'
              }`}
            />
            {errors.description && <span className="text-[10px] text-red-500 font-medium">{errors.description}</span>}
          </div>

          {/* Room Pricing & Amenities Informational Note */}
          <div className="bg-secondary/40 border border-border/70 rounded-xl p-3 flex items-start gap-2.5 text-xs text-muted-foreground">
            <AlertCircle size={15} className="text-muted-foreground shrink-0 mt-0.5" />
            <span>{t('roomPricingNotice') || 'Note: Base price and amenities are configured on individual rooms when adding or editing rooms.'}</span>
          </div>

          {/* Status Section (Active / Deactivated Switch & Explainer) */}
          {mode === 'EDIT' && (
            <div className="flex flex-col gap-2 pt-1 border-t border-border/50 min-w-0">
              <label className="text-[11px] sm:text-xs font-semibold text-foreground">{t('status')}</label>
              <div className="flex items-center gap-3 flex-wrap">
                {/* Switch Toggle */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={active}
                  onClick={() => setActive(!active)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    active ? 'bg-[#84cc16]' : 'bg-neutral-300 dark:bg-neutral-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      active ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>

                {/* Status Badge */}
                <span
                  className={`inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold border ${
                    active
                      ? 'bg-[#B9FBC0]/80 text-[#1B4332] border-[#74C69D]/60 dark:bg-emerald-950/60 dark:border-emerald-700/60 dark:text-emerald-300'
                      : 'bg-[#FEE2E2] text-rose-800 border-[#FCA5A5] dark:bg-rose-950/50 dark:border-rose-700/60 dark:text-rose-300'
                  }`}
                >
                  {active ? t('active') : t('deactivated')}
                </span>

                {/* Status Explainer */}
                <span className="text-[11px] sm:text-xs text-muted-foreground">
                  {active ? t('activeStatusDesc') : t('inactiveStatusDesc')}
                </span>
              </div>

              {/* How it works Advisory Box */}
              <div className="mt-1 bg-[#f7fee7] dark:bg-lime-950/25 border border-lime-200 dark:border-lime-800/40 rounded-xl p-3 sm:p-3.5 flex items-start gap-2.5">
                <AlertCircle size={16} className="text-stone-800 dark:text-lime-400 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-bold text-stone-900 dark:text-lime-200">{t('howItWorks')}</span>
                  <p className="text-[11px] text-stone-600 dark:text-stone-300 leading-relaxed">
                    {t('howItWorksDesc')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Upload Room Photos */}
          <div className="flex flex-col gap-1.5 pt-1.5 border-t border-border/50 min-w-0">
            <div>
              <h4 className="text-xs sm:text-[13px] font-bold text-foreground">{t('uploadRoomPhoto')}</h4>
              <p className="text-[10px] sm:text-[11px] text-muted-foreground">{t('uploadPhotoSubtitle')}</p>
            </div>

            {/* Dropzone & Isolated Scrollable Preview Gallery */}
            <div className="flex flex-col md:flex-row gap-3 items-stretch pt-0.5 w-full min-w-0 max-w-full">
              {/* Dropzone Column */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="w-full md:w-44 p-3 rounded-[18px] border-2 border-dashed border-border/80 hover:border-primary bg-secondary/15 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer transition-colors shrink-0 min-h-[145px]"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                  className="hidden"
                />

                <div className="w-9 h-9 rounded-full bg-[#d9f99d] text-stone-900 flex items-center justify-center shadow-xs">
                  {isUploading ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <ImagePlus size={16} />
                  )}
                </div>

                <div className="text-[11px] font-semibold text-foreground">{t('dragAndDrop')}</div>
                <div className="text-[9px] text-muted-foreground leading-tight px-1">
                  {t('recommendedImages')}
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="mt-0.5 px-4 py-1 rounded-full border border-border bg-white dark:bg-card text-[10px] font-semibold text-foreground hover:bg-secondary transition-colors cursor-pointer"
                >
                  {t('browse')}
                </button>
              </div>

              {/* Isolated Horizontal Scroll Gallery */}
              <div className="flex-1 min-w-0 w-full max-w-full overflow-x-auto overflow-y-hidden p-1 pb-2.5 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent min-h-[145px]">
                {images.length === 0 ? (
                  <div className="h-full w-full flex items-center justify-center text-xs text-muted-foreground border border-dashed border-border rounded-[18px] p-4 text-center">
                    No images uploaded yet.
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 w-max min-w-full">
                    {images.map((img, idx) => {
                      const isCover = img.url === coverImage || img.isCover;
                      return (
                        <div
                          key={img.id || idx}
                          onClick={() => handleSelectCover(img.url)}
                          className={`group relative w-24 h-32 sm:w-28 sm:h-36 rounded-[16px] overflow-hidden bg-secondary border-2 shrink-0 cursor-pointer transition-all ${
                            isCover
                              ? 'border-[#84cc16] shadow-md ring-2 ring-[#d9f99d]'
                              : 'border-border hover:border-foreground/40'
                          }`}
                        >
                          <Image
                            src={img.url}
                            alt={`Uploaded image ${idx + 1}`}
                            fill
                            sizes="112px"
                            className="object-cover"
                          />

                          {/* Cover Badge Overlay */}
                          {isCover && (
                            <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#d9f99d] text-stone-900 text-[9px] font-bold shadow-xs">
                              {t('cover')}
                            </div>
                          )}

                          {/* Delete 'X' Button Overlay */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveImage(idx);
                            }}
                            className="absolute top-2 right-2 w-5 h-5 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center transition-opacity opacity-80 hover:opacity-100"
                            aria-label="Remove image"
                          >
                            <X size={11} strokeWidth={2.5} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex justify-end gap-3 pt-2.5 border-t border-border/40 mt-0.5">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-[125px] sm:w-[140px] h-[38px] bg-secondary hover:bg-neutral-200/90 dark:hover:bg-secondary/70 border-0 border-transparent text-foreground font-medium text-xs sm:text-[13px] rounded-[24px] cursor-pointer transition-colors active:scale-[0.98]"
            >
              {tCommon('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-[135px] sm:w-[150px] h-[38px] bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-xs sm:text-[13px] rounded-[24px] cursor-pointer transition-all border border-transparent shadow-xs flex items-center justify-center gap-1.5"
            >
              {isSubmitting && <Loader2 size={15} className="animate-spin" />}
              <span>{isSubmitting ? tCommon('loading') : mode === 'CREATE' ? t('addRoomType') : tCommon('save')}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
