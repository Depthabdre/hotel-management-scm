'use client';

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { SeasonalPrice, CreateSeasonalPricePayload } from '@/types/pricing';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FormAlert } from '@/components/ui/FormAlert';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  FormProvider,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import {
  useCreateSeasonalPriceMutation,
  useUpdateSeasonalPriceMutation,
} from '@/hooks/pricing/useSeasonalPrices';
import { useRoomTypesQuery } from '@/hooks/rooms/useRoomTypes';
import { useToastStore } from '@/store/toast.store';
import { Calendar as CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  seasonalPriceSchema,
  type SeasonalPriceFormData,
} from '@/lib/validations/pricing';

import { useLocale, useTranslations } from 'next-intl';
import { formatApiError, formatDate } from '@/lib/i18n/formatters';

interface AddSeasonModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'CREATE' | 'EDIT';
  initialData?: SeasonalPrice | null;
}

export function AddSeasonModal({ isOpen, onClose, mode, initialData }: AddSeasonModalProps) {
  const locale = useLocale();
  const tSeasonal = useTranslations('SeasonalPricing');
  const tToasts = useTranslations('Toasts');
  const addToast = useToastStore((state) => state.addToast);

  const { data: roomTypesData } = useRoomTypesQuery({ includeInactive: false });
  const roomTypes = roomTypesData?.data ?? [];

  const createMutation = useCreateSeasonalPriceMutation();
  const updateMutation = useUpdateSeasonalPriceMutation();
  const isPending = createMutation.isPending || updateMutation.isPending;
  const activeError = mode === 'CREATE' ? createMutation.error : updateMutation.error;

  const form = useForm<SeasonalPriceFormData>({
    resolver: zodResolver(seasonalPriceSchema),
    mode: 'onChange',
    defaultValues: {
      name: mode === 'EDIT' && initialData ? initialData.name : '',
      rate: mode === 'EDIT' && initialData ? String(initialData.rate) : '',
      roomTypeId:
        mode === 'EDIT' && initialData
          ? initialData.roomTypeId !== null && initialData.roomTypeId !== undefined
            ? String(initialData.roomTypeId)
            : 'ALL'
          : 'ALL',
      startDate: mode === 'EDIT' && initialData ? new Date(initialData.startDate) : undefined,
      endDate: mode === 'EDIT' && initialData ? new Date(initialData.endDate) : undefined,
    },
  });

  // Re-sync form default values when opening in EDIT mode with initialData
  React.useEffect(() => {
    if (isOpen) {
      form.reset({
        name: mode === 'EDIT' && initialData ? initialData.name : '',
        rate: mode === 'EDIT' && initialData ? String(initialData.rate) : '',
        roomTypeId:
          mode === 'EDIT' && initialData
            ? initialData.roomTypeId !== null && initialData.roomTypeId !== undefined
              ? String(initialData.roomTypeId)
              : 'ALL'
            : 'ALL',
        startDate: mode === 'EDIT' && initialData ? new Date(initialData.startDate) : undefined,
        endDate: mode === 'EDIT' && initialData ? new Date(initialData.endDate) : undefined,
      });
    }
  }, [isOpen, mode, initialData, form]);

  const formatToYYYYMMDD = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleSubmit = async (data: SeasonalPriceFormData) => {
    const payload: CreateSeasonalPricePayload = {
      roomTypeId:
        data.roomTypeId && data.roomTypeId !== 'ALL'
          ? Number(data.roomTypeId)
          : null,
      name: data.name.trim(),
      startDate: formatToYYYYMMDD(data.startDate),
      endDate: formatToYYYYMMDD(data.endDate),
      rate: Number(data.rate),
    };

    try {
      if (mode === 'CREATE') {
        await createMutation.mutateAsync(payload);
        addToast(tToasts('seasonCreated'), 'success');
      } else if (mode === 'EDIT' && initialData) {
        await updateMutation.mutateAsync({ id: initialData.id, payload });
        addToast(tToasts('seasonUpdated'), 'success');
      }
      onClose();
    } catch (err: unknown) {
      const message = formatApiError(err, locale);
      addToast(message, 'error');
    }
  };

  const selectItems = [
    { label: tSeasonal('allRoomTypes'), value: 'ALL' },
    ...roomTypes.map((rt) => ({
      label: rt.name,
      value: String(rt.id),
    })),
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] sm:max-w-lg rounded-[28px] bg-card text-card-foreground p-6 sm:p-8 max-h-[90vh] overflow-y-auto overflow-x-hidden shadow-2xl border border-border font-poppins">
        <div className="flex flex-col gap-6 min-w-0">
          {/* Header */}
          <div className="flex flex-col gap-1.5 min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-foreground leading-tight">
              {mode === 'CREATE' ? tSeasonal('addSeasonTitle') : tSeasonal('editSeasonTitle')}
            </h2>
            <p className="text-xs sm:text-sm font-normal text-muted-foreground">
              {tSeasonal('formSubtitle')}
            </p>
          </div>

          {/* Form */}
          <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col gap-6">
              {/* Inputs */}
              <div className="flex flex-col gap-3">
                {/* Seasonal Name */}
                <FormField
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium text-foreground">
                        {tSeasonal('seasonName')} <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder={tSeasonal('seasonNamePlaceholder')}
                          className="w-full h-10 border border-border rounded-full text-sm font-normal text-foreground bg-white dark:bg-card outline-none focus:border-primary placeholder:text-muted-foreground"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Room Type */}
                <FormField
                  name="roomTypeId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium text-foreground">
                        {tSeasonal('roomType')} <span className="text-destructive">*</span>
                      </FormLabel>
                      <Select
                        value={field.value ?? 'ALL'}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full h-10 border border-border rounded-full text-xs font-normal text-muted-foreground outline-none bg-white dark:bg-card text-left flex justify-between items-center cursor-pointer px-3">
                            <SelectValue placeholder={tSeasonal('roomType')} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-popover text-popover-foreground border border-border rounded-md shadow-md">
                          <SelectGroup>
                            {selectItems.map((item) => (
                              <SelectItem
                                key={item.value}
                                value={item.value}
                                className="capitalize py-2 px-4 hover:bg-secondary cursor-pointer"
                              >
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Seasonal Rate */}
                <FormField
                  name="rate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium text-foreground">
                        {tSeasonal('rate')} (ETB) <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="any"
                          min="0.01"
                          placeholder={tSeasonal('ratePlaceholder')}
                          className="w-full h-10 border border-border rounded-full text-sm font-normal text-foreground bg-white dark:bg-card outline-none focus:border-primary placeholder:text-muted-foreground"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Start Date */}
                <FormField
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium text-foreground">
                        {tSeasonal('startDate')} <span className="text-destructive">*</span>
                      </FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                "w-full h-10 border border-border rounded-full text-sm font-medium outline-none flex justify-between items-center bg-white dark:bg-card text-foreground cursor-pointer hover:bg-secondary transition-colors px-3",
                                !field.value && "text-muted-foreground font-normal"
                              )}
                            >
                              {field.value ? (
                                formatDate(field.value, locale)
                              ) : (
                                <span>{tSeasonal('selectDate')}</span>
                              )}
                              <CalendarIcon className="w-4 h-4 text-foreground flex-shrink-0" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent
                          side="bottom"
                          align="start"
                          className="w-auto p-0 bg-popover text-popover-foreground border border-border rounded-md shadow-lg z-[10000] [--radius:0.3rem]"
                        >
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={{ before: new Date() }}
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* End Date */}
                <FormField
                  name="endDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium text-foreground">
                        {tSeasonal('endDate')} <span className="text-destructive">*</span>
                      </FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                "w-full h-10 border border-border rounded-full text-sm font-medium outline-none flex justify-between items-center bg-white dark:bg-card text-foreground cursor-pointer hover:bg-secondary transition-colors px-3",
                                !field.value && "text-muted-foreground font-normal"
                              )}
                            >
                              {field.value ? (
                                formatDate(field.value, locale)
                              ) : (
                                <span>{tSeasonal('selectDate')}</span>
                              )}
                              <CalendarIcon className="w-4 h-4 text-foreground flex-shrink-0" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent
                          side="bottom"
                          align="start"
                          className="w-auto p-0 bg-popover text-popover-foreground border border-border rounded-md shadow-lg z-[10000] [--radius:0.3rem]"
                        >
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) => {
                              const today = new Date(); today.setHours(0, 0, 0, 0);
                              if (date < today) return true;
                              const start = form.getValues('startDate');
                              if (start && date <= start) return true;
                              return false;
                            }}
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Buttons */}
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 h-10 rounded-3xl bg-secondary hover:bg-neutral-200/90 dark:hover:bg-secondary/70 border-0 border-transparent text-sm font-semibold text-foreground transition-all cursor-pointer active:scale-[0.98]"
                >
                  {tSeasonal('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 h-10 rounded-3xl bg-primary text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {mode === 'CREATE' ? tSeasonal('savePrice') : tSeasonal('updatePrice')}
                </button>
              </div>

              {/* Error */}
              <div className="w-full">
                <FormAlert error={activeError} />
              </div>
            </form>
          </FormProvider>
        </div>
      </DialogContent>
    </Dialog>
  );
}
