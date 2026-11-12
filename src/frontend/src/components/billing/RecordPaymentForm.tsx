'use client';

import React, { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Invoice } from '@/types/invoices';
import { useRecordPaymentMutation } from '@/hooks/invoices/useInvoices';
import {
  FormProvider as Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { CheckCircle2 } from 'lucide-react';
import { useToastStore } from '@/store/toast.store';
import { useLocale, useTranslations } from 'next-intl';
import { formatApiError, formatCurrency, formatPaymentMethod } from '@/lib/i18n/formatters';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const recordPaymentSchema = z.object({
  amount: z.coerce.number().positive('Amount must be positive'),
  method: z.enum(['CASH', 'CARD_POS', 'TELEBIRR', 'BANK_TRANSFER', 'CHAPA'] as const, {
    required_error: 'Please select a payment method',
  }),
  reference: z.string().optional(),
});

type RecordPaymentFormValues = z.infer<typeof recordPaymentSchema>;

export interface RecordPaymentFormProps {
  invoice: Invoice;
}

export function RecordPaymentForm({ invoice }: RecordPaymentFormProps) {
  const locale = useLocale();
  const tBilling = useTranslations('Billing');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');
  const tToasts = useTranslations('Toasts');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const addToast = useToastStore((state) => state.addToast);
  const recordPayment = useRecordPaymentMutation();
  const balance = Number(invoice.balance || 0);
  const halfBalance = Math.ceil(balance / 2);

  const form = useForm<RecordPaymentFormValues>({
    resolver: zodResolver(recordPaymentSchema),
    defaultValues: {
      amount: balance,
      method: undefined,
      reference: '',
    },
  });

  const watchedAmount = useWatch({ control: form.control, name: 'amount' });
  const watchedMethod = useWatch({ control: form.control, name: 'method' });

  const onSubmit = (data: RecordPaymentFormValues) => {
    recordPayment.mutate(
      {
        id: invoice.id,
        payload: {
          amount: data.amount,
          method: data.method,
          reference: data.reference,
        },
      },
      {
        onSuccess: () => {
          form.reset({
            amount: 0,
            method: undefined,
            reference: '',
          });
          addToast(tToasts('paymentRecorded'), 'success');
        },
        onError: (err: unknown) => {
          const message = formatApiError(err, locale);
          addToast(message, 'error');
        },
      }
    );
  };

  const handleSetAmount = (amt: number) => {
    form.setValue('amount', amt, { shouldValidate: true });
  };

  const handlePreSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isValid = await form.trigger();
    if (isValid) {
      setIsConfirmOpen(true);
    }
  };

  const handleFinalConfirm = () => {
    setIsConfirmOpen(false);
    form.handleSubmit(onSubmit)();
  };

  const isPaidOrVoid = invoice.status === 'PAID' || invoice.status === 'VOID';

  if (isPaidOrVoid) {
    return (
      <div className="bg-card text-card-foreground rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-xs border border-border flex flex-col items-center justify-center text-center w-full min-h-[14rem] sm:min-h-[16rem] font-poppins">
        <CheckCircle2 className={`w-12 h-12 sm:w-16 sm:h-16 mb-3 sm:mb-4 ${invoice.status === 'VOID' ? 'text-destructive' : 'text-primary'}`} />
        <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-1.5">
          {invoice.status === 'VOID' ? tBilling('invoiceVoided') : tBilling('fullyPaid')}
        </h3>
        <p className="text-muted-foreground text-sm max-w-[250px]">
          {invoice.status === 'VOID'
            ? tBilling('invoiceVoidedDesc')
            : tBilling('fullyPaidDesc')}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-3xl p-6 sm:p-8 shadow-xl border border-border w-full flex flex-col gap-6 font-poppins">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-foreground">{tBilling('recordPayment')}</h2>
        <p className="text-sm text-muted-foreground font-medium mt-1">
          {tBilling('recordPaymentSubtitle')}
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={handlePreSubmit} className="flex flex-col gap-4 font-poppins">
          {/* Quick Options */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-medium">{tBilling('quickOptions')}</span>
            <button
              type="button"
              onClick={() => handleSetAmount(halfBalance)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-all cursor-pointer font-poppins ${
                watchedAmount === halfBalance
                  ? 'bg-primary border-primary text-primary-foreground font-semibold shadow-2xs'
                  : 'bg-secondary hover:bg-secondary-hover border-border text-foreground font-medium'
              }`}
            >
              50% ({formatCurrency(halfBalance, locale)})
            </button>
            <button
              type="button"
              onClick={() => handleSetAmount(balance)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-all cursor-pointer font-poppins ${
                watchedAmount === balance
                  ? 'bg-primary border-primary text-primary-foreground font-semibold shadow-2xs'
                  : 'bg-secondary hover:bg-secondary-hover border-border text-foreground font-medium'
              }`}
            >
              100% ({formatCurrency(balance, locale)})
            </button>
          </div>

          {/* Method Field */}
          <FormField
            control={form.control}
            name="method"
            render={({ field }) => (
              <FormItem className="flex flex-col gap-1.5 space-y-0">
                <FormLabel className="text-xs text-muted-foreground font-medium flex items-center gap-1 font-poppins">
                  {tBilling('paymentMethod')} <span className="text-destructive font-bold">*</span>
                </FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="w-full h-10 px-4 border border-border rounded-full text-sm outline-none bg-white dark:bg-card text-foreground font-poppins">
                      <SelectValue placeholder={tBilling('selectMethod')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="bg-popover rounded-xl shadow-md border border-border text-popover-foreground font-poppins">
                    <SelectGroup>
                      <SelectItem value="CASH">{formatPaymentMethod('CASH', tEnums)}</SelectItem>
                      <SelectItem value="CARD_POS">{formatPaymentMethod('CARD_POS', tEnums)}</SelectItem>
                      <SelectItem value="TELEBIRR">{formatPaymentMethod('TELEBIRR', tEnums)}</SelectItem>
                      <SelectItem value="BANK_TRANSFER">{formatPaymentMethod('BANK_TRANSFER', tEnums)}</SelectItem>
                      <SelectItem value="CHAPA">{formatPaymentMethod('CHAPA', tEnums)}</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <FormMessage className="text-xs font-poppins" />
              </FormItem>
            )}
          />

          {/* Amount Field */}
          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem className="flex flex-col gap-1.5 space-y-0">
                <FormLabel className="text-xs text-muted-foreground font-medium flex items-center gap-1 font-poppins">
                  {tBilling('receivedAmount')} <span className="text-destructive font-bold">*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min="0.01"
                    step="any"
                    placeholder="0.00"
                    {...field}
                    className="w-full h-10 px-4 border border-border rounded-full text-sm outline-none bg-white dark:bg-card text-foreground focus:ring-1 focus:ring-primary font-poppins"
                  />
                </FormControl>
                <FormMessage className="text-xs font-poppins" />
              </FormItem>
            )}
          />

          {/* Remark / Reference Textarea Field */}
          <FormField
            control={form.control}
            name="reference"
            render={({ field }) => (
              <FormItem className="flex flex-col gap-1.5 space-y-0">
                <FormLabel className="text-xs text-muted-foreground font-medium font-poppins">{tBilling('remark')}</FormLabel>
                <FormControl>
                  <Textarea
                    rows={3}
                    placeholder={tBilling('remarkPlaceholder')}
                    {...field}
                    className="w-full p-3 border border-border rounded-xl text-sm outline-none bg-white dark:bg-card text-foreground focus:ring-1 focus:ring-primary min-h-[80px] resize-none font-poppins"
                  />
                </FormControl>
                <FormMessage className="text-xs font-poppins" />
              </FormItem>
            )}
          />

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={recordPayment.isPending}
            className="w-full h-11 bg-primary text-primary-foreground text-sm font-semibold rounded-full mt-2 hover:bg-primary-hover transition-colors active:scale-[0.98] shadow-xs cursor-pointer font-poppins"
          >
            {recordPayment.isPending ? tBilling('processing') : tBilling('confirmPayment')}
          </Button>

          {recordPayment.isError && (
            <p className="text-xs text-destructive text-center mt-1 font-medium font-poppins">
              {tBilling('failedToRecordPayment')}
            </p>
          )}
        </form>
      </Form>

      {/* Payment Confirmation Dialog */}
      <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <AlertDialogContent className="font-poppins">
          <AlertDialogHeader>
            <AlertDialogTitle>{tBilling('confirmPaymentModalTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {tBilling('confirmPaymentModalDesc', {
                amount: formatCurrency(watchedAmount || 0, locale),
                method: watchedMethod ? formatPaymentMethod(watchedMethod, tEnums) : tBilling('selectMethod'),
                invoiceNumber: invoice.number,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon('cancel') || 'Cancel'}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleFinalConfirm}
              className="bg-primary text-primary-foreground hover:bg-primary-hover font-semibold cursor-pointer font-poppins"
            >
              {tBilling('confirmPayment')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
