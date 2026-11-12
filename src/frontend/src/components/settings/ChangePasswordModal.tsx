'use client'

import React, { useState, useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LockKeyhole, Eye, EyeOff, BadgeCheck, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog'
import { FormAlert } from '@/components/ui/FormAlert'
import {
  FormProvider,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form'
import {
  changePasswordSchema,
  type ChangePasswordFormData,
} from '@/lib/validations/settings'
import { useChangePasswordMutation } from '@/hooks/useAuthMutations'
import { useToastStore } from '@/store/toast.store'

const REQUIREMENTS_CONFIG = [
  { key: 'reqMinLength' as const, test: (v: string) => v.length >= 8 },
  { key: 'reqUppercase' as const, test: (v: string) => /[A-Z]/.test(v) },
  { key: 'reqLowercase' as const, test: (v: string) => /[a-z]/.test(v) },
  { key: 'reqNumber' as const, test: (v: string) => /\d/.test(v) },
  { key: 'reqSymbol' as const, test: (v: string) => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(v) },
]

import { useLocale, useTranslations } from 'next-intl'
import { formatApiError } from '@/lib/i18n/formatters'

interface ChangePasswordModalProps {
  isOpen: boolean
  onClose: () => void
}

export function ChangePasswordModal({ isOpen, onClose }: ChangePasswordModalProps) {
  const locale = useLocale()
  const tSettings = useTranslations('Settings')
  const tToasts = useTranslations('Toasts')
  const addToast = useToastStore((s) => s.addToast)
  const changePasswordMutation = useChangePasswordMutation()

  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const form = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onChange',
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  })

  const newPassword = useWatch({ control: form.control, name: 'newPassword' })
  const confirmPassword = useWatch({ control: form.control, name: 'confirmPassword' })

  const requirements = useMemo(
    () => REQUIREMENTS_CONFIG.map((r) => ({ key: r.key, label: tSettings(r.key), met: r.test(newPassword || '') })),
    [newPassword, tSettings],
  )

  const allRequirementsMet = useMemo(
    () => requirements.every((r) => r.met),
    [requirements],
  )

  const passwordsMatch = newPassword && confirmPassword && newPassword === confirmPassword
  const canSubmit = allRequirementsMet && passwordsMatch

  const handleSubmit = async (data: ChangePasswordFormData) => {
    try {
      await changePasswordMutation.mutateAsync({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      })
      addToast(tToasts('passwordChanged'), 'success')
      onClose()
    } catch (err: unknown) {
      const message = formatApiError(err, locale)
      addToast(message, 'error')
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-full sm:max-w-xl rounded-3xl bg-card text-card-foreground p-8 shadow-xl border border-border max-h-[90vh] overflow-y-auto">
        <div className="flex flex-col gap-10">
          {/* Header */}
          <div className="flex items-center gap-3">
            <LockKeyhole className="h-6 w-6 text-foreground" strokeWidth={2} />
            <h2 className="text-lg font-semibold text-foreground leading-7 font-poppins">
              {tSettings('changePasswordTitle')}
            </h2>
          </div>

          <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col gap-10">
              {/* Input fields */}
              <div className="flex w-full flex-col gap-2.5">
                <FormField
                  name="currentPassword"
                  render={({ field }) => (
                    <FormItem className="w-full">
                      <FormLabel className="text-sm font-medium text-foreground font-poppins">
                        {tSettings('currentPassword')} <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <div className="relative flex items-center mt-1">
                          <input
                            {...field}
                            type={showCurrentPassword ? 'text' : 'password'}
                            placeholder={tSettings('currentPasswordPlaceholder')}
                            className="h-10 w-full rounded-full border border-border bg-white dark:bg-card px-4 pr-12 text-sm font-normal text-foreground outline-none transition-all focus:border-primary placeholder:text-muted-foreground"
                          />
                          <button
                            type="button"
                            aria-label={showCurrentPassword ? 'Hide password' : 'Show password'}
                            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                          >
                            {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  name="newPassword"
                  render={({ field }) => (
                    <FormItem className="w-full">
                      <FormLabel className="text-sm font-medium text-foreground font-poppins">
                        {tSettings('newPassword')} <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <div className="relative flex items-center mt-1">
                          <input
                            {...field}
                            type={showNewPassword ? 'text' : 'password'}
                            placeholder={tSettings('newPasswordPlaceholder')}
                            className="h-10 w-full rounded-full border border-border bg-white dark:bg-card px-4 pr-12 text-sm font-normal text-foreground outline-none transition-all focus:border-primary placeholder:text-muted-foreground"
                          />
                          <button
                            type="button"
                            aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                            onClick={() => setShowNewPassword(!showNewPassword)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                          >
                            {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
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
                    <FormItem className="w-full">
                      <FormLabel className="text-sm font-medium text-foreground font-poppins">
                        {tSettings('confirmPassword')} <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <div className="relative flex items-center mt-1">
                          <input
                            {...field}
                            type={showConfirmPassword ? 'text' : 'password'}
                            placeholder={tSettings('confirmPasswordPlaceholder')}
                            className="h-10 w-full rounded-full border border-border bg-white dark:bg-card px-4 pr-12 text-sm font-normal text-foreground outline-none transition-all focus:border-primary placeholder:text-muted-foreground"
                          />
                          <button
                            type="button"
                            aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                          >
                            {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Password requirements */}
              {newPassword !== undefined && (
                <div className="flex flex-col gap-2.5">
                  <p className="text-sm font-medium text-foreground font-poppins">
                    {tSettings('passwordMustHave')}
                  </p>
                  {requirements.map((req) => (
                    <div key={req.key} className="flex items-center gap-3">
                      <BadgeCheck
                        size={24}
                        className={req.met ? 'text-primary' : 'text-destructive'}
                        strokeWidth={2}
                      />
                      <span
                        className={`text-sm font-medium ${
                          req.met ? 'text-foreground' : 'text-destructive'
                        }`}
                      >
                        {req.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Error */}
              <div className="w-full">
                <FormAlert error={changePasswordMutation.error} />
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-3xl bg-secondary px-6 py-2.5 text-sm font-semibold text-foreground transition-all hover:bg-secondary-hover border border-border cursor-pointer"
                >
                  {tSettings('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={!canSubmit || changePasswordMutation.isPending}
                  className="flex items-center gap-2 rounded-3xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary-hover active:scale-[0.98] disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {changePasswordMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  {tSettings('updatePassword')}
                </button>
              </div>
            </form>
          </FormProvider>
        </div>
      </DialogContent>
    </Dialog>
  )
}
