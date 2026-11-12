'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForgotPasswordMutation } from '@/hooks/useAuthMutations'
import { Loader2 } from 'lucide-react'
import { useToastStore } from '@/store/toast.store'
import { useRouter } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import {
  FormProvider,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form'
import {
  forgotPasswordSchema,
  type ForgotPasswordFormData,
} from '@/lib/validations/auth'

export default function ForgotPasswordForm() {
  const router = useRouter()
  const locale = useLocale()
  const t = useTranslations('Auth')
  const addToast = useToastStore((s) => s.addToast)
  const { mutateAsync: sendReset, isPending } = useForgotPasswordMutation()

  const form = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onChange',
    defaultValues: { email: '' },
  })

  const handleSubmit = async (data: ForgotPasswordFormData) => {
    try {
      await sendReset(data)
      router.push(`/${locale}/verify-reset-otp?email=${encodeURIComponent(data.email)}`)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred.'
      addToast(message, 'error')
    }
  }

  return (
    <div className="flex flex-col gap-6 font-poppins">

      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-foreground leading-tight">
          {t('forgotPasswordTitle')}
        </h1>
        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
          {t('forgotPasswordSubtitle')}
        </p>
      </div>
      <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col gap-6 w-full">
        <FormField
          name="email"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel className="text-sm font-medium text-foreground">
                {t('emailLabel')} <span className="text-red-500">*</span>
              </FormLabel>
              <FormControl>
                <input
                  type="email"
                  placeholder={t('emailPlaceholder')}
                  disabled={isPending}
                  className={`w-full bg-white dark:bg-card border rounded-full px-5 py-3 pr-12 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all ${
                    fieldState.invalid
                      ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100 dark:focus:ring-red-950'
                      : fieldState.isDirty
                        ? 'border-primary focus:border-primary-hover focus:ring-2 focus:ring-primary/30'
                        : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/30'
                  }`}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <button
          type="submit"
          disabled={isPending}
          className="w-full h-12 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm rounded-full transition-all active:scale-[0.98] disabled:opacity-70 flex items-center justify-center gap-2 cursor-pointer shadow-xs"
        >
          {isPending ? (
            <Loader2 className="animate-spin" size={18} />
          ) : (
            t('sendCodeButton')
          )}
        </button>
      </form>
    </FormProvider>
    </div>
  )
}
