// frontend/src/components/checkin/PaymentMethodModal.tsx
'use client';

import React, { useState } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { PaymentMethod } from '@/types/invoices';
import { paymentMethodModalSchema } from '@/lib/validations/checkin';
import { useTranslations } from 'next-intl';
import { formatPaymentMethod } from '@/lib/i18n/formatters';
import { cn } from '@/lib/utils';

interface PaymentData {
  method: PaymentMethod;
  amount: number;
  remark: string;
}

interface PaymentMethodModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: PaymentData) => void;
  isPending: boolean;
  defaultAmount?: number;
}

export function PaymentMethodModal({
  isOpen,
  onClose,
  onConfirm,
  isPending,
  defaultAmount = 0,
}: PaymentMethodModalProps) {
  const tCheckIn = useTranslations('CheckIn');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');

  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [amountInput, setAmountInput] = useState<string>(
    defaultAmount > 0 ? defaultAmount.toString() : ''
  );
  const [prevDefaultAmount, setPrevDefaultAmount] = useState(defaultAmount);
  const [remark, setRemark] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  // Synchronize state during render whenever defaultAmount changes from fresh summary
  if (defaultAmount !== prevDefaultAmount) {
    setPrevDefaultAmount(defaultAmount);
    setAmountInput(defaultAmount > 0 ? defaultAmount.toString() : '');
    setError(null);
  }

  const handleClose = () => {
    setMethod('CASH');
    setAmountInput(defaultAmount > 0 ? defaultAmount.toString() : '');
    setRemark('');
    setError(null);
    onClose();
  };

  const handleConfirm = () => {
    const result = paymentMethodModalSchema.safeParse({
      method,
      amount: amountInput,
      remark,
    });

    if (!result.success) {
      const firstError = result.error.errors[0]?.message || 'Invalid payment details';
      setError(firstError);
      return;
    }

    setError(null);
    onConfirm({
      method: result.data.method,
      amount: result.data.amount,
      remark: result.data.remark || '',
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="bg-card w-full max-w-[95vw] sm:max-w-[450px] p-6 sm:p-8 rounded-3xl border border-border shadow-xl flex flex-col gap-6 font-poppins">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold tracking-tight text-foreground font-poppins">
            {tCheckIn('paymentMethodTitle')}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground font-medium mt-1 font-poppins">
            {tCheckIn('paymentMethodDesc')}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-xs text-muted-foreground font-medium flex items-center gap-1 font-poppins">
              {tCheckIn('selectMethod')} <span className="text-destructive font-bold">*</span>
            </label>
            <Select
              value={method}
              onValueChange={(val) => {
                setMethod(val as PaymentMethod);
                if (error) setError(null);
              }}
            >
              <SelectTrigger className="w-full h-10 px-4 border border-border rounded-full text-sm outline-none bg-white dark:bg-card text-foreground font-poppins">
                <SelectValue placeholder={tCheckIn('selectMethod')} />
              </SelectTrigger>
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
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs text-muted-foreground font-medium flex items-center gap-1 font-poppins">
              {tCheckIn('amountLabel')} <span className="text-destructive font-bold">*</span>
            </label>
            <Input
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                if (error) setError(null);
              }}
              className={cn(
                'w-full h-10 px-4 border border-border rounded-full text-sm outline-none bg-white dark:bg-card text-foreground focus:ring-1 focus:ring-primary font-poppins',
                error && 'border-destructive focus:ring-destructive'
              )}
            />
            {error && (
              <p className="text-xs text-destructive font-medium pl-1 font-poppins">{error}</p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs text-muted-foreground font-medium font-poppins">
              {tCheckIn('transactionReference')}
            </label>
            <Textarea
              rows={3}
              placeholder={tCheckIn('transactionReference')}
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              className="w-full p-3 border border-border rounded-xl text-sm outline-none bg-white dark:bg-card text-foreground focus:ring-1 focus:ring-primary min-h-[80px] resize-none font-poppins"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="h-10 min-w-[100px] px-5 rounded-full bg-secondary text-foreground font-medium text-xs hover:bg-secondary-hover border border-border transition-all duration-150 active:scale-[0.98] cursor-pointer flex items-center justify-center font-poppins shrink-0 whitespace-nowrap"
          >
            {tCommon('cancel')}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isPending}
            className="h-10 min-w-[140px] px-6 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-xs transition-all duration-150 active:scale-[0.98] cursor-pointer shadow-xs flex items-center justify-center disabled:opacity-50 font-poppins shrink-0 whitespace-nowrap"
          >
            {isPending ? tCommon('loading') : tCheckIn('confirmPayment')}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

