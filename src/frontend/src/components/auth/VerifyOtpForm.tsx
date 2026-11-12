// frontend/src/components/auth/VerifyOtpForm.tsx
'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useVerifyResetOtpMutation, useForgotPasswordMutation } from '@/hooks/useAuthMutations';
import { FormAlert } from '@/components/ui/FormAlert';
import { Loader2 } from 'lucide-react';
import { HmsError } from '@/types/error';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';

export default function VerifyOtpForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('Auth');
  const email = searchParams.get('email') || '';

  const [otpValue, setOtpValue] = useState('');
  const [visibleError, setVisibleError] = useState<Error | null>(null);
  const [resendSuccess, setResendSuccess] = useState(false);

  const verifyMutation = useVerifyResetOtpMutation();
  const forgotPasswordMutation = useForgotPasswordMutation();

  useEffect(() => {
    if (!visibleError) return;
    const timer = setTimeout(() => setVisibleError(null), 5000);
    return () => clearTimeout(timer);
  }, [visibleError]);

  const allFilled = otpValue.length === 6;

  const handleVerify = async () => {
    if (!allFilled || !email) return;
    try {
      await verifyMutation.mutateAsync({ email, otp: otpValue });
      router.push(`/${locale}/reset-password?email=${encodeURIComponent(email)}&token=${encodeURIComponent(otpValue)}`);
    } catch (err) {
      setVisibleError(err instanceof Error ? err : new Error('An unexpected error occurred.'));
    }
  };

  const handleResend = async () => {
    try {
      await forgotPasswordMutation.mutateAsync({ email });
      setResendSuccess(true);
      setVisibleError(null);
      setTimeout(() => setResendSuccess(false), 3000);
    } catch (err) {
      setVisibleError(err instanceof Error ? err : new Error('Failed to resend code.'));
    }
  };

  if (!email) {
    return (
      <div className="text-center py-8">
        <p className="text-sm text-red-500 font-medium">Invalid reset link.</p>
        <p className="text-xs text-gray-500 mt-2">
          Please go back to the forgot password page and try again.
        </p>
      </div>
    );
  }

  const otpError = visibleError instanceof HmsError ? visibleError : null;
  const isRateLimited = otpError?.code === 'RATE_LIMITED';
  const isInvalidToken = otpError?.code === 'INVALID_TOKEN';
  const isPending = verifyMutation.isPending;

  return (
    <div className="flex flex-col gap-6 w-full">
      {visibleError && (
        <div className="fixed bottom-8 right-8 z-[9999] w-[calc(100vw-64px)] md:w-[380px] shadow-xl animate-in fade-in slide-in-from-bottom-5 duration-300">
          <FormAlert error={visibleError} />
        </div>
      )}

      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-foreground leading-tight">
          {t('verifyOtpTitle')}
        </h1>
        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
          {t('verifyOtpSubtitle')}: <span className="font-semibold text-foreground">{email}</span>
        </p>
      </div>

      <div className="w-full flex justify-center py-2">
        <InputOTP
          maxLength={6}
          value={otpValue}
          onChange={(val: string) => setOtpValue(val)}
          disabled={isPending}
        >
          <InputOTPGroup>
            <InputOTPSlot index={0} />
            <InputOTPSlot index={1} />
            <InputOTPSlot index={2} />
            <InputOTPSlot index={3} />
            <InputOTPSlot index={4} />
            <InputOTPSlot index={5} />
          </InputOTPGroup>
        </InputOTP>
      </div>

      <button
        type="button"
        onClick={handleVerify}
        disabled={!allFilled || isPending}
        className="w-full h-12 rounded-full font-semibold text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed bg-primary hover:bg-primary-hover text-primary-foreground disabled:opacity-50 shadow-xs"
      >
        {isPending ? (
          <Loader2 className="animate-spin" size={18} />
        ) : (
          t('verifyButton')
        )}
      </button>

      {isInvalidToken && !isRateLimited && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleResend}
            disabled={forgotPasswordMutation.isPending}
            className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors cursor-pointer disabled:opacity-50"
          >
            {forgotPasswordMutation.isPending ? 'Sending...' : resendSuccess ? 'Code sent!' : t('resendCode')}
          </button>
        </div>
      )}
    </div>
  );
}