'use client';

import React, { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  FormProvider,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import { useAddFolioItemMutation } from '@/hooks/reservations/useReservations';
import { useToastStore } from '@/store/toast.store';
import { formatApiError } from '@/lib/i18n/formatters';
import { folioSchema, type FolioFormData } from '@/lib/validations/checkin';
import {
  Trash2,
  SquarePen,
  Plus as PlusIcon,
  Minus,
  Plus,
  UtensilsCrossed,
  Wine,
  Shirt,
  Flower2,
  Layers,
  Package,
  ReceiptText,
  Calculator,
  CircleAlert,
} from 'lucide-react';
import { FolioCategory } from '@/types/folio';
import { useLocale, useTranslations } from 'next-intl';
import { formatCurrency, formatCurrencyUnit } from '@/lib/i18n/formatters';
import { cn } from '@/lib/utils';

interface AddFolioModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservationId: number;
}

type FolioCategoryType = 'RESTAURANT' | 'MINIBAR' | 'LAUNDRY' | 'SPA' | 'OTHER' | 'EXTRA';

const CATEGORY_OPTIONS: { key: string; value: FolioCategoryType; icon: React.ElementType; color: string }[] = [
  { key: 'RESTAURANT', value: 'RESTAURANT', icon: UtensilsCrossed, color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800' },
  { key: 'MINIBAR', value: 'MINIBAR', icon: Wine, color: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800' },
  { key: 'LAUNDRY', value: 'LAUNDRY', icon: Shirt, color: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800' },
  { key: 'SPA', value: 'SPA', icon: Flower2, color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800' },
  { key: 'EXTRA', value: 'EXTRA', icon: Layers, color: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800' },
  { key: 'OTHER', value: 'OTHER', icon: Package, color: 'text-neutral-600 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700' },
];

const CATEGORY_SUGGESTIONS: Record<string, string[]> = {
  RESTAURANT: ['Dinner Buffet', 'Room Service', 'Breakfast Extra', 'Beverages'],
  MINIBAR: ['Bottled Water', 'Soft Drink', 'Snack Pack', 'Wine/Beer'],
  LAUNDRY: ['Dry Cleaning', 'Shirt Pressing', 'Express Wash'],
  SPA: ['Body Massage', 'Facial Treatment', 'Sauna & Steam'],
  EXTRA: ['Extra Bed', 'Late Checkout Fee', 'Airport Transfer'],
  OTHER: ['Damage Fee', 'Key Replacement', 'Miscellaneous'],
};

export function AddFolioModal({ isOpen, onClose, reservationId }: AddFolioModalProps) {
  const locale = useLocale();
  const tCheckIn = useTranslations('CheckIn');
  const tCommon = useTranslations('Common');

  const addToast = useToastStore((state) => state.addToast);
  const addMutation = useAddFolioItemMutation();
  const isPending = addMutation.isPending;

  const DRAFT_STORAGE_KEY = `folio_draft_res_${reservationId}`;
  
  const [items, setItems] = useState<FolioFormData[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = sessionStorage.getItem(`folio_draft_res_${reservationId}`);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch {
        // Ignore JSON parse errors
      }
    }
    return [];
  });

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  
  const [isRestoredDraft, setIsRestoredDraft] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = sessionStorage.getItem(`folio_draft_res_${reservationId}`);
        if (saved) {
          const parsed = JSON.parse(saved);
          return Array.isArray(parsed) && parsed.length > 0;
        }
      } catch {
        // Ignore JSON parse errors
      }
    }
    return false;
  });

  const form = useForm<FolioFormData>({
    resolver: zodResolver(folioSchema),
    mode: 'onChange',
    defaultValues: {
      category: 'RESTAURANT',
      description: '',
      unitPrice: '',
      quantity: '1',
    },
  });

  const updateItemsAndDraft = (newItems: FolioFormData[]) => {
    setItems(newItems);
    if (typeof window !== 'undefined') {
      if (newItems.length > 0) {
        sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(newItems));
      } else {
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        setIsRestoredDraft(false);
      }
    }
  };

  const handleClearDraft = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    }
    setItems([]);
    setIsRestoredDraft(false);
    setEditingIndex(null);
    form.reset({ category: 'RESTAURANT', description: '', unitPrice: '', quantity: '1' });
  };

  const selectedCategory = useWatch({ control: form.control, name: 'category' });
  const watchedQuantity = useWatch({ control: form.control, name: 'quantity' });
  const watchedUnitPrice = useWatch({ control: form.control, name: 'unitPrice' });

  // Real-time calculation preview
  const numQty = parseInt(watchedQuantity || '1') || 0;
  const numPrice = parseFloat(watchedUnitPrice || '0') || 0;
  const lineSubtotal = numQty > 0 && numPrice > 0 ? numQty * numPrice : 0;

  // Running total of all staged items
  const totalStagedAmount = items.reduce((acc, curr) => {
    return acc + (parseInt(curr.quantity) || 0) * (parseFloat(curr.unitPrice) || 0);
  }, 0);

  const handleClose = () => {
    setEditingIndex(null);
    form.reset({ category: 'RESTAURANT', description: '', unitPrice: '', quantity: '1' });
    onClose();
  };

  const onAddOrUpdateItem = (data: FolioFormData) => {
    if (editingIndex !== null) {
      const newItems = [...items];
      newItems[editingIndex] = data;
      updateItemsAndDraft(newItems);
      setEditingIndex(null);
    } else {
      updateItemsAndDraft([...items, data]);
    }
    form.reset({
      category: data.category,
      description: '',
      unitPrice: '',
      quantity: '1',
    });
  };

  const handleEdit = (index: number) => {
    setEditingIndex(index);
    form.reset(items[index]);
  };

  const handleDelete = (index: number) => {
    if (editingIndex === index) {
      setEditingIndex(null);
      form.reset({ category: 'RESTAURANT', description: '', unitPrice: '', quantity: '1' });
    }
    updateItemsAndDraft(items.filter((_, i) => i !== index));
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    form.reset({ category: selectedCategory || 'RESTAURANT', description: '', unitPrice: '', quantity: '1' });
  };

  const handleStepQuantity = (delta: number) => {
    const current = parseInt(form.getValues('quantity')) || 0;
    const nextVal = Math.max(1, current + delta);
    form.setValue('quantity', String(nextVal), { shouldValidate: true, shouldDirty: true });
  };

  const handleSelectPreset = (text: string) => {
    form.setValue('description', text, { shouldValidate: true, shouldDirty: true });
  };

  const handleSaveChanges = async () => {
    const finalItems = [...items];
    const currentDesc = form.getValues('description');
    const currentPrice = form.getValues('unitPrice');

    if (editingIndex !== null) {
      const isValid = await form.trigger();
      if (!isValid) {
        return;
      }
      finalItems[editingIndex] = form.getValues();
    } else if (items.length === 0) {
      const isValid = await form.trigger();
      if (!isValid) {
        return;
      }
      finalItems.push(form.getValues());
    } else if (currentDesc || currentPrice) {
      const isValid = await form.trigger();
      if (isValid) {
        finalItems.push(form.getValues());
      } else {
        return;
      }
    }

    if (finalItems.length === 0) {
      addToast(tCheckIn('addFolioDesc'), 'error');
      return;
    }

    try {
      const payloadItems = finalItems.map((item) => ({
        description: item.description.trim(),
        category: item.category as FolioCategory,
        quantity: parseInt(item.quantity) || 1,
        unitPrice: parseFloat(item.unitPrice) || 0,
      }));

      await addMutation.mutateAsync({
        id: reservationId,
        payload: { items: payloadItems },
      });
      addToast(tCheckIn('postAllItems'), 'success');
      
      // Clear draft on successful save
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      }
      setItems([]);
      setIsRestoredDraft(false);
      handleClose();
    } catch (err: unknown) {
      const message = formatApiError(err, locale);
      addToast(message, 'error');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="bg-card w-full max-w-[95vw] sm:max-w-[560px] max-h-[88vh] p-0 rounded-[28px] border border-border shadow-2xl flex flex-col overflow-hidden font-poppins">
        {/* Pinned Header */}
        <DialogHeader className="p-6 pb-4 border-b border-border/40 shrink-0">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-secondary/80 border border-border/70 flex items-center justify-center text-foreground shrink-0 shadow-2xs">
              <ReceiptText className="w-4 h-4 text-foreground/80" />
            </div>
            <div className="flex flex-col text-left">
              <DialogTitle className="text-base sm:text-lg font-semibold tracking-tight text-foreground font-poppins">
                {tCheckIn('addFolioTitle')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground font-normal font-poppins">
                {tCheckIn('addFolioDesc')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Scrollable Content Body */}
        <div className="p-6 flex-1 min-h-0 overflow-y-auto flex flex-col gap-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          
          {/* Restored Draft Recovery Banner */}
          {isRestoredDraft && items.length > 0 && (
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F7FEE7] dark:bg-primary/15 border border-[#D9F99D] dark:border-primary/30 shadow-2xs animate-in fade-in slide-in-from-top-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <CircleAlert size={18} strokeWidth={1.5} className="text-foreground dark:text-primary shrink-0" />
                <p className="text-xs text-foreground font-normal font-poppins leading-relaxed">
                  Restored unsaved draft ({items.length} items). Review or add to folio.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClearDraft}
                className="text-xs font-medium text-destructive hover:underline shrink-0 cursor-pointer transition-colors"
              >
                Clear draft
              </button>
            </div>
          )}

          {/* SECTION 1: Item Entry Form */}
          <div className="bg-muted/30 dark:bg-muted/10 p-4 sm:p-5 rounded-2xl border border-border/70 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 font-poppins">
                <Calculator className="w-3.5 h-3.5" />
                {editingIndex !== null ? 'Edit Staged Item' : tCheckIn('addFolioTitle')}
              </span>
              {editingIndex !== null && (
                <span className="text-[11px] font-semibold text-primary px-2.5 py-0.5 rounded-full bg-primary/10 border border-primary/20 font-poppins">
                  Editing Item #{editingIndex + 1}
                </span>
              )}
            </div>

            <FormProvider {...form}>
              <form onSubmit={form.handleSubmit(onAddOrUpdateItem)} className="flex flex-col gap-3.5">
                
                {/* Category Quick Chips */}
                <FormField
                  name="category"
                  render={({ field }) => (
                    <FormItem className="space-y-1.5">
                      <FormLabel className="text-xs font-semibold text-foreground font-poppins">{tCheckIn('categoryLabel')}</FormLabel>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                        {CATEGORY_OPTIONS.map((cat) => {
                          const Icon = cat.icon;
                          const isSelected = field.value === cat.value;
                          const label = tCheckIn(`categories.${cat.key}`);
                          return (
                            <button
                              key={cat.value}
                              type="button"
                              onClick={() => field.onChange(cat.value)}
                              className={cn(
                                'flex flex-col items-center justify-center gap-1 p-2 rounded-xl border text-[11px] font-medium transition-all cursor-pointer font-poppins',
                                isSelected
                                  ? 'bg-primary text-primary-foreground border-primary font-semibold shadow-2xs'
                                  : 'bg-secondary/40 border-border text-muted-foreground hover:bg-secondary hover:text-foreground'
                              )}
                            >
                              <Icon className={cn('w-4 h-4', isSelected ? 'text-primary-foreground' : 'text-muted-foreground')} />
                              <span className="truncate">{label}</span>
                            </button>
                          );
                        })}
                      </div>
                      <FormMessage className="text-[11px] font-poppins" />
                    </FormItem>
                  )}
                />

                {/* Description Input + Quick Presets */}
                <FormField
                  name="description"
                  render={({ field }) => (
                    <FormItem className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <FormLabel className="text-xs font-semibold text-foreground font-poppins">
                          {tCheckIn('descriptionLabel')} <span className="text-destructive">*</span>
                        </FormLabel>
                        <span className="text-[10px] text-muted-foreground font-normal font-poppins">{tCheckIn('suggestions')}</span>
                      </div>
                      <FormControl>
                        <Input
                          placeholder="e.g. Room service, Spa massage, Laundry..."
                          className="w-full px-3.5 py-2 h-10 border-border bg-white dark:bg-card text-foreground rounded-xl text-xs outline-none focus-visible:ring-1 focus-visible:ring-primary shadow-2xs font-poppins"
                          {...field}
                        />
                      </FormControl>

                      {/* Category Quick Suggestion Pills */}
                      {CATEGORY_SUGGESTIONS[selectedCategory] && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {CATEGORY_SUGGESTIONS[selectedCategory].map((sugg) => (
                            <button
                              key={sugg}
                              type="button"
                              onClick={() => handleSelectPreset(sugg)}
                              className="text-[10px] px-2.5 py-1 rounded-full bg-secondary hover:bg-secondary-hover text-muted-foreground hover:text-foreground border border-border transition-colors cursor-pointer font-poppins"
                            >
                              + {sugg}
                            </button>
                          ))}
                        </div>
                      )}
                      <FormMessage className="text-[11px] font-poppins" />
                    </FormItem>
                  )}
                />

                {/* Quantity and Unit Price Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* Quantity Input */}
                  <FormField
                    name="quantity"
                    render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="text-xs font-semibold text-foreground font-poppins">
                          {tCheckIn('quantityLabel')} <span className="text-destructive">*</span>
                        </FormLabel>
                        <div className="relative flex items-center">
                          <button
                            type="button"
                            onClick={() => handleStepQuantity(-1)}
                            className="absolute left-1 size-7 rounded-lg bg-secondary hover:bg-secondary-hover text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer border border-border/50"
                          >
                            <Minus size={12} />
                          </button>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              step="1"
                              className="w-full text-center px-9 py-2 h-10 border-border bg-white dark:bg-card text-foreground rounded-xl text-xs font-semibold outline-none focus-visible:ring-1 focus-visible:ring-primary shadow-2xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none font-poppins"
                              {...field}
                              value={field.value}
                              onChange={(e) => field.onChange(e.target.value)}
                            />
                          </FormControl>
                          <button
                            type="button"
                            onClick={() => handleStepQuantity(1)}
                            className="absolute right-1 size-7 rounded-lg bg-secondary hover:bg-secondary-hover text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer border border-border/50"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                        <FormMessage className="text-[11px] font-poppins" />
                      </FormItem>
                    )}
                  />

                  {/* Unit Price Input */}
                  <FormField
                    name="unitPrice"
                    render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="text-xs font-semibold text-foreground font-poppins">
                          {tCheckIn('unitPriceLabel')} <span className="text-destructive">*</span>
                        </FormLabel>
                        <div className="relative flex items-center">
                          <span className="absolute left-3 text-[11px] font-bold text-muted-foreground pointer-events-none font-poppins">
                            {formatCurrencyUnit(locale)}
                          </span>
                          <FormControl>
                            <Input
                              type="number"
                              min="0"
                              step="1"
                              placeholder="0"
                              className="w-full pl-11 pr-3 py-2 h-10 border-border bg-white dark:bg-card text-foreground rounded-xl text-xs font-semibold outline-none focus-visible:ring-1 focus-visible:ring-primary shadow-2xs font-poppins"
                              {...field}
                              value={field.value}
                              onChange={(e) => field.onChange(e.target.value)}
                            />
                          </FormControl>
                        </div>
                        <FormMessage className="text-[11px] font-poppins" />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Real-Time Line Calculation Preview & Add Item Button */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 mt-1 border-t border-border/40">
                  <div className="flex items-center gap-2 text-xs font-poppins">
                    <span className="text-muted-foreground font-normal">{tCheckIn('subtotal')}:</span>
                    <span className="font-semibold text-foreground text-sm">
                      {formatCurrency(lineSubtotal, locale)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    {editingIndex !== null && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleCancelEdit}
                        className="h-8 px-3 rounded-full text-xs font-medium cursor-pointer font-poppins"
                      >
                        {tCommon('cancel')}
                      </Button>
                    )}
                    <Button
                      type="submit"
                      size="sm"
                      className="h-9 px-4.5 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-xs rounded-full shadow-xs transition-all duration-150 active:scale-[0.97] cursor-pointer flex items-center gap-1.5 border border-transparent font-poppins"
                    >
                      <PlusIcon className="w-3.5 h-3.5 mr-0.5 text-primary-foreground" />
                      {editingIndex !== null ? 'Update Item' : tCheckIn('addItemToList')}
                    </Button>
                  </div>
                </div>
              </form>
            </FormProvider>
          </div>

          {/* SECTION 2: Added Items List */}
          {items.length > 0 && (
            <div className="flex flex-col gap-2.5 font-poppins">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  {tCheckIn('pendingItemsQueue', { count: items.length })}
                </span>
                <span className="text-[11px] text-muted-foreground">Ready to post</span>
              </div>

              <div className="flex flex-col gap-2 max-h-[160px] overflow-y-auto pr-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                {items.map((item, idx) => {
                  const itemTotal = (parseInt(item.quantity) || 1) * (parseFloat(item.unitPrice) || 0);
                  const isItemEditing = editingIndex === idx;
                  const catConfig = CATEGORY_OPTIONS.find((c) => c.value === item.category) || CATEGORY_OPTIONS[0];
                  const CatIcon = catConfig.icon;
                  const catLabel = tCheckIn(`categories.${catConfig.key}`);

                  return (
                    <div
                      key={idx}
                      className={cn(
                        'flex items-center justify-between p-3 rounded-2xl border transition-all',
                        isItemEditing
                          ? 'bg-primary/10 border-primary/50 shadow-xs'
                          : 'bg-card border-border/70 hover:border-border'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={cn('size-8 rounded-xl flex items-center justify-center shrink-0 border', catConfig.color)}>
                          <CatIcon className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-medium text-foreground truncate">{item.description}</span>
                          <span className="text-[10px] text-muted-foreground font-normal">
                            {item.quantity} × {formatCurrency(item.unitPrice, locale)} · <span>{catLabel}</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-semibold text-foreground">
                          {formatCurrency(itemTotal, locale)}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleEdit(idx)}
                            className="size-7 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
                            title="Edit item"
                          >
                            <SquarePen size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(idx)}
                            className="size-7 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive flex items-center justify-center transition-colors cursor-pointer"
                            title="Delete item"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Pinned Modal Footer Actions */}
        <div className="px-6 py-4 border-t border-border/40 shrink-0 bg-card flex flex-col sm:flex-row items-center justify-between gap-3 font-poppins">
          {items.length > 0 ? (
            <div className="flex items-center gap-1.5 text-xs self-start sm:self-auto">
              <span className="text-muted-foreground font-normal">{tCheckIn('tableTotal')}:</span>
              <span className="font-semibold text-foreground text-sm">
                {formatCurrency(totalStagedAmount, locale)}
              </span>
            </div>
          ) : (
            <div className="hidden sm:block" />
          )}

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              className="flex-1 sm:flex-initial min-w-[120px] sm:min-w-[135px] h-10 rounded-full font-medium text-xs border border-border bg-secondary hover:bg-secondary-hover text-foreground transition-all cursor-pointer font-poppins"
            >
              {tCommon('cancel')}
            </Button>
            <Button
              type="button"
              onClick={handleSaveChanges}
              disabled={isPending || (items.length === 0 && !form.getValues('description'))}
              className="flex-1 sm:flex-initial min-w-[135px] sm:min-w-[150px] h-10 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-xs rounded-full shadow-2xs transition-all active:scale-[0.97] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 border border-transparent font-poppins"
            >
              {isPending ? tCheckIn('postingItems') : items.length > 0 ? `${tCheckIn('postAllItems')} (${items.length})` : tCheckIn('postAllItems')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

