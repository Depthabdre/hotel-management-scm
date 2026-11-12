'use client'

import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useResetPasswordMutation } from '@/hooks/useAuthMutations'
import { Loader2, Eye, EyeOff, BadgeCheck, ArrowLeft, X } from 'lucide-react'
import { FormAlert } from '@/components/ui/FormAlert'
import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/routing'
import { useToastStore } from '@/store/toast.store'
import { HmsError } from '@/types/error'
import { ActionSuccessCard } from '@/components/ui/ActionSuccessCard'
import {
  FormProvider,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form'
import {
  resetPasswordSchema,
  type ResetPasswordFormData,
} from '@/lib/validations/auth'

interface ResetPasswordFormProps {
  email: string
  resetToken: string
  passwordLabel?: string
  confirmPasswordLabel?: string
  buttonLabel?: string
  showRequirements?: boolean
}

export default function ResetPasswordForm({
  email,
  resetToken,
  passwordLabel,
  confirmPasswordLabel,
  buttonLabel,
  showRequirements = false,
}: ResetPasswordFormProps) {
  const t = useTranslations('Auth')
  const { mutate: resetPw, isPending, error, isSuccess } = useResetPasswordMutation()

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const form = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onSubmit',
    defaultValues: { newPassword: '', confirmPassword: '' },
  })

  const newPassword = useWatch({ control: form.control, name: 'newPassword' })
  const confirmPassword = useWatch({ control: form.control, name: 'confirmPassword' })

  const requirements = useMemo(
    () => [
      { key: 'ruleMinLength', label: t('ruleMinLength'), met: (newPassword || '').length >= 8 },
      { key: 'ruleUppercase', label: t('ruleUppercase'), met: /[A-Z]/.test(newPassword || '') },
      { key: 'ruleLowercase', label: t('ruleLowercase'), met: /[a-z]/.test(newPassword || '') },
      { key: 'ruleNumber', label: t('ruleNumber'), met: /\d/.test(newPassword || '') },
      { key: 'ruleSymbol', label: t('ruleSymbol'), met: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword || '') },
    ],
    [newPassword, t],
  )

  const allRequirementsMet = useMemo(
    () => requirements.every((r) => r.met),
    [requirements],
  )

  const passwordsMatch = newPassword && confirmPassword && newPassword === confirmPassword
  const canSubmit = allRequirementsMet && passwordsMatch

  const addToast = useToastStore((s) => s.addToast)
  const router = useRouter()

  const handleSubmit = (data: ResetPasswordFormData) => {
    resetPw(
      { email, resetToken, newPassword: data.newPassword },
      {
        onError: (err) => {
          if (err instanceof HmsError && !err.isNetworkError && err.status < 500) {
            addToast(err.message, 'error')
          }
        },
      },
    )
  }

  if (isSuccess) {
    return (
      <div className="fixed inset-0 z-[9999] bg-black/10 supports-backdrop-filter:backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
        <ActionSuccessCard
          title={t('passwordUpdatedTitle')}
          description={t('passwordUpdatedDescription')}
          buttonText={t('goToLogin')}
          onButtonClick={() => router.push('/login')}
          imageSrc="/HD/image (3).png"
          className="w-full max-w-[500px]"
        />
      </div>
    )
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col gap-6 w-full">
        <FormField
          name="newPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm font-medium text-foreground">
                {passwordLabel || t('newPasswordLabel')} <span className="text-red-500">*</span>
              </FormLabel>
              <FormControl>
                <div className="relative flex items-center">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    disabled={isPending}
                    className="w-full bg-white dark:bg-card border border-border rounded-full px-5 py-3 pr-12 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/30"
                    {...field}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm font-medium text-foreground">
                {confirmPasswordLabel || t('confirmPasswordLabel')} <span className="text-red-500">*</span>
              </FormLabel>
              <FormControl>
                <div className="relative flex items-center">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    placeholder="••••••••"
                    disabled={isPending}
                    className="w-full bg-white dark:bg-card border border-border rounded-full px-5 py-3 pr-12 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/30"
                    {...field}
                  />
                  <button
                    type="button"
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  >
                    {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </FormControl>
              <FormMessage />
              {!passwordsMatch && confirmPassword && (
                <span className="text-xs font-medium text-red-400 mt-1 block">
                  Passwords do not match
                </span>
              )}
            </FormItem>
          )}
        />

        {showRequirements && newPassword !== undefined && (
          <div className="flex flex-col gap-3 p-4 rounded-2xl bg-secondary/60 dark:bg-card border border-border">
            <p className="text-sm font-semibold text-foreground font-sans">
              {t('passwordRulesTitle')}
            </p>
            <div className="flex flex-col gap-2.5">
              {requirements.map((req) => (
                <div key={req.key} className="flex items-center gap-2.5">
                  {req.met ? (
                    <BadgeCheck
                      size={20}
                      className="text-[#84cc16] dark:text-primary shrink-0"
                      strokeWidth={2}
                    />
                  ) : (
                    <X
                      size={20}
                      className="text-red-500 dark:text-red-400 shrink-0"
                      strokeWidth={2}
                    />
                  )}
                  <span
                    className={`text-sm ${
                      req.met
                        ? 'text-[#84cc16] dark:text-primary font-semibold'
                        : 'text-red-500 dark:text-red-400 font-normal'
                    }`}
                  >
                    {req.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <FormAlert error={error} />

        {error && !(error instanceof HmsError && (error.isNetworkError || error.status >= 500)) && (
          <Link
            href="/forgot-password"
            className="flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft size={16} />
            {t('backToLogin')}
          </Link>
        )}

        <button
          type="submit"
          disabled={!canSubmit || isPending}
          className="w-full h-12 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm rounded-full transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-xs"
        >
          {isPending ? (
            <Loader2 className="animate-spin" size={18} />
          ) : (
            buttonLabel || t('resetPasswordButton')
          )}
        </button>
      </form>
    </FormProvider>
  )
}
