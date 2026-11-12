import React, { useState } from 'react';
import { useRecordPrepaymentMutation } from '@/hooks/reservations/useReservations';
import { createPrepaymentSchema } from '@/lib/validations/booking';
import { cn } from '@/lib/utils';
import { PaymentMethod } from '@/types/invoices';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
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
import { useToastStore } from '@/store/toast.store';
import { AlertCircle } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { formatCurrency, formatPaymentMethod } from '@/lib/i18n/formatters';

interface PrepaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservationId: number;
  totalAmount: number;
  guestName?: string;
  roomNumber?: string;
  isPhoneBooking?: boolean;
  onSuccess?: () => void;
}

const PAYMENT_METHODS_LIST: PaymentMethod[] = [
  'CASH',
  'CARD_POS',
  'TELEBIRR',
  'BANK_TRANSFER',
  'CHAPA',
];

export function PrepaymentModal({
  isOpen,
  onClose,
  reservationId,
  totalAmount,
  guestName,
  roomNumber,
  isPhoneBooking = false,
  onSuccess,
}: PrepaymentModalProps) {
  const locale = useLocale();
  const tReservations = useTranslations('Reservations');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');

  const addToast = useToastStore((state) => state.addToast);
  const recordPrepayment = useRecordPrepaymentMutation();

  const halfAmount = Math.ceil(totalAmount / 2);

  const [prevKey, setPrevKey] = useState(`${reservationId}-${totalAmount}-${isOpen}`);
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [amount, setAmount] = useState<string>(totalAmount > 0 ? totalAmount.toString() : '');
  const [remark, setRemark] = useState<string>('');
  const [errors, setErrors] = useState<{ amount?: string; method?: string; reference?: string }>({});

  // Synchronize state during render whenever reservation, totalAmount, or isOpen changes
  const currentKey = `${reservationId}-${totalAmount}-${isOpen}`;
  if (currentKey !== prevKey) {
    setPrevKey(currentKey);
    setAmount(totalAmount > 0 ? totalAmount.toString() : '');
    setMethod('CASH');
    setRemark('');
    setErrors({});
  }

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  const handleSetAmount = (val: number) => {
    setAmount(val.toString());
    setErrors((prev) => ({ ...prev, amount: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const result = createPrepaymentSchema(totalAmount).safeParse({
      amount,
      method,
      reference: remark,
    });

    if (!result.success) {
      const fieldErrors: { amount?: string; method?: string; reference?: string } = {};
      result.error.errors.forEach((err) => {
        const field = err.path[0] as keyof typeof fieldErrors;
        if (field && !fieldErrors[field]) {
          fieldErrors[field] = err.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setErrors({});

    try {
      await recordPrepayment.mutateAsync({
        id: reservationId,
        payload: {
          amount: result.data.amount,
          method: result.data.method,
          ...(result.data.reference?.trim() && { reference: result.data.reference.trim() }),
        },
      });

      addToast(tReservations('prepaymentSuccess'), 'success');
      setErrors({});
      if (onSuccess) {
        onSuccess();
      } else {
        handleClose();
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to record deposit.';
      addToast(message, 'error');
    }
  };

  const currentNumericAmount = parseFloat(amount) || 0;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="bg-card w-full max-w-[95vw] sm:max-w-[450px] p-6 sm:p-8 rounded-3xl border border-border shadow-xl flex flex-col gap-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold tracking-tight text-foreground font-poppins">
            {isPhoneBooking ? tReservations('prepaymentTitle') : tReservations('paymentMethod')}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground font-medium mt-1">
            {guestName ? (
              <span>
                {guestName}
                {roomNumber ? ` (${tReservations('roomNumber', { number: roomNumber })})` : ''} • {tReservations('total')}: <strong className="text-foreground">{formatCurrency(totalAmount, locale)}</strong>
              </span>
            ) : (
              <span>
                {tReservations('bookingId')} #BI-00{reservationId} • {tReservations('total')}: <strong className="text-foreground">{formatCurrency(totalAmount, locale)}</strong>
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        {isPhoneBooking && (
          <div className="flex items-center gap-2.5 p-3 rounded-2xl border bg-[#F7FEE7] dark:bg-primary/15 border-[#D9F99D] dark:border-primary/30 shadow-2xs">
            <AlertCircle strokeWidth={1.5} className="w-4 h-4 shrink-0 text-foreground dark:text-primary" />
            <p className="text-xs font-poppins font-normal leading-snug text-foreground">
              {tReservations('prepaymentDesc')}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 font-poppins">
          {/* Quick Options */}
          {totalAmount > 0 && (
            <div className="flex flex-col gap-1.5 w-full">
              <span className="text-xs text-muted-foreground font-medium">{tReservations('paymentAmount')}:</span>
              <div className="flex items-center gap-2.5 w-full">
                <button
                  type="button"
                  onClick={() => handleSetAmount(halfAmount)}
                  className={`flex-1 w-1/2 py-2.5 px-3 rounded-2xl border transition-all cursor-pointer flex flex-col items-center justify-center leading-tight ${
                    currentNumericAmount === halfAmount
                      ? 'bg-primary border-primary text-primary-foreground font-semibold shadow-2xs'
                      : 'bg-secondary hover:bg-secondary-hover border-border text-foreground font-medium'
                  }`}
                >
                  <span className="text-xs font-semibold">{tReservations('halfPayment', { amount: formatCurrency(halfAmount, locale) })}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetAmount(totalAmount)}
                  className={`flex-1 w-1/2 py-2.5 px-3 rounded-2xl border transition-all cursor-pointer flex flex-col items-center justify-center leading-tight ${
                    currentNumericAmount === totalAmount
                      ? 'bg-primary border-primary text-primary-foreground font-semibold shadow-2xs'
                      : 'bg-secondary hover:bg-secondary-hover border-border text-foreground font-medium'
                  }`}
                >
                  <span className="text-xs font-semibold">{tReservations('fullPayment', { amount: formatCurrency(totalAmount, locale) })}</span>
                </button>
              </div>
            </div>
          )}

          {/* Payment Method */}
          <div className="flex flex-col gap-1.5 space-y-0">
            <label className="text-xs text-muted-foreground font-medium flex items-center gap-1">
              {tReservations('paymentMethod')} <span className="text-destructive font-bold">*</span>
            </label>
            <Select
              value={method}
              onValueChange={(val) => {
                setMethod(val as PaymentMethod);
                if (errors.method) setErrors((prev) => ({ ...prev, method: undefined }));
              }}
            >
              <SelectTrigger className={cn(
                "w-full h-10 px-4 border border-border rounded-full text-sm outline-none bg-white dark:bg-card text-foreground",
                errors.method && "border-destructive focus:ring-destructive"
              )}>
                <SelectValue placeholder={tReservations('paymentMethod')} />
              </SelectTrigger>
              <SelectContent className="bg-popover rounded-xl shadow-md border border-border text-popover-foreground">
                <SelectGroup>
                  {PAYMENT_METHODS_LIST.map((pm) => (
                    <SelectItem key={pm} value={pm}>
                      {formatPaymentMethod(pm, tEnums)}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            {errors.method && (
              <p className="text-xs text-destructive font-medium pl-1">{errors.method}</p>
            )}
          </div>

          {/* Received / Deposit Amount */}
          <div className="flex flex-col gap-1.5 space-y-0">
            <label className="text-xs text-muted-foreground font-medium flex items-center gap-1">
              {tReservations('paymentAmount')} <span className="text-destructive font-bold">*</span>
            </label>
            <Input
              type="number"
              min="0.01"
              step="any"
              placeholder="0.00"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
              }}
              className={cn(
                'w-full h-10 px-4 border border-border rounded-full text-sm outline-none bg-white dark:bg-card text-foreground focus:ring-1 focus:ring-primary',
                errors.amount && 'border-destructive focus:ring-destructive'
              )}
            />
            {errors.amount && (
              <p className="text-xs text-destructive font-medium pl-1">{errors.amount}</p>
            )}
          </div>

          {/* Remark / Reference Textarea */}
          <div className="flex flex-col gap-1.5 space-y-0">
            <label className="text-xs text-muted-foreground font-medium">{tReservations('transactionRef')}</label>
            <Textarea
              rows={3}
              placeholder={tReservations('transactionPlaceholder')}
              value={remark}
              onChange={(e) => {
                setRemark(e.target.value);
                if (errors.reference) setErrors((prev) => ({ ...prev, reference: undefined }));
              }}
              className={cn(
                "w-full p-3 border border-border rounded-xl text-sm outline-none bg-white dark:bg-card text-foreground focus:ring-1 focus:ring-primary min-h-[80px] resize-none font-poppins",
                errors.reference && "border-destructive focus:ring-destructive"
              )}
            />
            {errors.reference && (
              <p className="text-xs text-destructive font-medium pl-1">{errors.reference}</p>
            )}
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={recordPrepayment.isPending}
              className="h-10 px-6 rounded-full font-medium bg-secondary hover:bg-secondary-hover border border-border text-foreground text-xs cursor-pointer transition-colors"
            >
              {isPhoneBooking ? tReservations('skip') : tCommon('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={recordPrepayment.isPending}
              className="h-10 px-6 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold rounded-full shadow-xs text-xs cursor-pointer transition-all active:scale-[0.98]"
            >
              {recordPrepayment.isPending ? tReservations('processing') : tReservations('recordPayment')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

