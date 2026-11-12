'use client';

import React, { useState, useMemo } from 'react';
import { Reservation } from '@/types/reservations';
import { useGenerateInvoiceMutation } from '@/hooks/invoices/useInvoices';
import { generateInvoiceSchema, GenerateInvoiceFormData } from '@/lib/validations/invoice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { useToastStore } from '@/store/toast.store';
import { useLocale, useTranslations } from 'next-intl';
import { formatApiError, formatCategory, formatCurrency } from '@/lib/i18n/formatters';

export interface GenerateInvoiceModalProps {
  reservation: Reservation;
  onClose: () => void;
}

export function GenerateInvoiceModal({ reservation, onClose }: GenerateInvoiceModalProps) {
  const locale = useLocale();
  const tBilling = useTranslations('Billing');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');
  const tToasts = useTranslations('Toasts');
  const addToast = useToastStore((state) => state.addToast);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, setIsPending] = useState(false);

  const folioItems = useMemo(() => reservation.folioSummary?.unbilledItems || [], [reservation]);

  const [formData, setFormData] = useState<GenerateInvoiceFormData>(() => ({
    reservationId: reservation.id,
    billedTo: reservation.guest?.fullName || '',
    folioItemIds: reservation.folioSummary?.unbilledItems?.map((item) => item.id) || [],
  }));

  const generateInvoice = useGenerateInvoiceMutation();

  const toggleFolioItem = (itemId: number) => {
    setFormData((prev) => {
      const currentIds = prev.folioItemIds || [];
      const exists = currentIds.includes(itemId);
      const nextIds = exists
        ? currentIds.filter((id) => id !== itemId)
        : [...currentIds, itemId];
      return { ...prev, folioItemIds: nextIds };
    });
  };

  const toggleAll = () => {
    setFormData((prev) => {
      const currentIds = prev.folioItemIds || [];
      const allSelected = currentIds.length === folioItems.length;
      return {
        ...prev,
        folioItemIds: allSelected ? [] : folioItems.map((item) => item.id),
      };
    });
  };

  const selectedTotal = useMemo(() => {
    const currentIds = formData.folioItemIds || [];
    return folioItems
      .filter((item) => currentIds.includes(item.id))
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);
  }, [folioItems, formData.folioItemIds]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const result = generateInvoiceSchema.safeParse(formData);
    if (!result.success) {
      const formattedErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const fieldName = issue.path[0] as string;
        if (fieldName && !formattedErrors[fieldName]) {
          formattedErrors[fieldName] = issue.message;
        }
      });
      setFieldErrors(formattedErrors);
      return;
    }

    try {
      setIsPending(true);
      await generateInvoice.mutateAsync(formData);

      addToast(tToasts('invoiceGenerated'), 'success');
      onClose();
    } catch (err: unknown) {
      const message = formatApiError(err, locale);
      addToast(message, 'error');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200 font-poppins">
      <div className="relative w-full max-w-[560px] bg-card text-card-foreground border border-border rounded-[24px] p-6 shadow-2xl overflow-y-auto max-h-[90vh] animate-in zoom-in-95 duration-200">

        <div className="mb-3">
          <h2 className="text-base font-bold text-foreground leading-tight">
            {tBilling('generateInvoiceModalTitle')}
          </h2>
          <p className="text-xs text-muted-foreground mt-1 font-normal">
            {tBilling('generateInvoiceModalSubtitle', { id: reservation.id })}
          </p>
        </div>

        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4 mt-6 font-poppins">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-foreground">
              {tBilling('billedTo')}
            </label>
            <Input
              type="text"
              name="billedTo"
              value={formData.billedTo || ''}
              onChange={handleInputChange}
              placeholder={tBilling('billedToPlaceholder')}
              className={`h-10 px-4 rounded-full text-sm bg-white dark:bg-card text-foreground border placeholder:text-muted-foreground font-poppins ${
                fieldErrors.billedTo ? 'border-destructive bg-destructive/10' : 'border-border'
              }`}
            />
            {fieldErrors.billedTo && (
              <span className="text-xs text-destructive font-medium">{fieldErrors.billedTo}</span>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between px-1">
              <label className="text-xs font-medium text-foreground">{tBilling('folioItems')}</label>
              {folioItems.length > 0 && (
                <button
                  type="button"
                  onClick={toggleAll}
                  className="text-xs text-primary font-medium hover:underline cursor-pointer font-poppins"
                >
                  {(formData.folioItemIds?.length || 0) === folioItems.length ? tBilling('deselectAll') : tBilling('selectAll')}
                </button>
              )}
            </div>

            <div className="flex flex-col border border-border rounded-2xl overflow-hidden max-h-[220px] overflow-y-auto custom-scrollbar bg-white dark:bg-card">
              {folioItems.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground font-poppins">{tBilling('noFolioItemsFound')}</div>
              ) : (
                <div className="divide-y divide-border font-poppins">
                  {folioItems.map((item) => {
                    const isSelected = formData.folioItemIds?.includes(item.id);
                    return (
                      <label
                        key={item.id}
                        className={`flex items-center gap-3 p-3 cursor-pointer hover:bg-secondary/50 transition-colors ${isSelected ? 'bg-primary/10' : ''}`}
                      >
                        <Checkbox
                          checked={isSelected || false}
                          onCheckedChange={() => toggleFolioItem(item.id)}
                          className="data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=checked]:border-primary"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-foreground truncate">{item.description}</p>
                          <p className="text-[11px] text-muted-foreground capitalize">{formatCategory(item.category, tEnums)}</p>
                        </div>
                        <span className="text-xs font-semibold text-foreground whitespace-nowrap">
                          {formatCurrency(item.amount, locale)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
            {fieldErrors.folioItemIds && (
              <span className="text-xs text-destructive font-medium px-1">{fieldErrors.folioItemIds}</span>
            )}
          </div>

          <div className="flex items-center justify-between p-4 bg-secondary/50 rounded-2xl border border-border mt-2 font-poppins">
            <span className="text-sm text-muted-foreground">{tBilling('totalSelectedAmount')}</span>
            <span className="text-lg font-bold text-foreground">{formatCurrency(selectedTotal.toString(), locale)}</span>
          </div>

          <div className="flex justify-end gap-3 mt-4 font-poppins">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isPending}
              className="px-6 h-10 bg-secondary hover:bg-secondary-hover border border-border text-foreground font-semibold text-xs rounded-full cursor-pointer transition-colors font-poppins"
            >
              {tCommon('cancel') || 'Cancel'}
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="px-6 h-10 bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs rounded-full cursor-pointer transition-all shadow-xs font-poppins"
            >
              {isPending ? tBilling('generating') : tBilling('generateInvoice')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}