'use client'

import React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { UserRound, Loader2 } from 'lucide-react'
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
  editProfileSchema,
  type EditProfileFormData,
} from '@/lib/validations/settings'
import { useUpdateUserMutation } from '@/hooks/useUsers'
import { useAuthStore } from '@/store/auth.store'
import { useToastStore } from '@/store/toast.store'

interface EditProfileModalProps {
  isOpen: boolean
  onClose: () => void
}

import { useLocale, useTranslations } from 'next-intl'
import { formatApiError } from '@/lib/i18n/formatters'

export function EditProfileModal({ isOpen, onClose }: EditProfileModalProps) {
  const locale = useLocale()
  const tSettings = useTranslations('Settings')
  const tToasts = useTranslations('Toasts')
  const user = useAuthStore((s) => s.user)
  const updateUser = useAuthStore((s) => s.updateUser)
  const addToast = useToastStore((s) => s.addToast)

  const updateMutation = useUpdateUserMutation()

  const form = useForm<EditProfileFormData>({
    resolver: zodResolver(editProfileSchema),
    mode: 'onChange',
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      telegramUsername: user?.telegramUsername ?? '',
    },
  })

  const handleSubmit = async (data: EditProfileFormData) => {
    if (!user) return

    try {
      const response = await updateMutation.mutateAsync({
        id: user.id,
        payload: {
          firstName: data.firstName,
          lastName: data.lastName,
          telegramUsername: data.telegramUsername || undefined,
        },
      })
      updateUser(response.data)
      addToast(tToasts('profileUpdated'), 'success')
      onClose()
    } catch (err: unknown) {
      const message = formatApiError(err, locale)
      addToast(message, 'error')
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-full sm:max-w-2xl rounded-3xl bg-card text-card-foreground p-8 shadow-xl border border-border max-h-[90vh] overflow-y-auto">
        <div className="flex flex-col gap-10">
          {/* Header */}
          <div className="flex items-center gap-3">
            <UserRound className="h-6 w-6 text-foreground" strokeWidth={2} />
            <h2 className="text-lg font-semibold text-foreground leading-7 font-poppins">
              {tSettings('editProfileTitle')}
            </h2>
          </div>

          <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col gap-10">
              {/* Input fields row */}
              <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
                <FormField
                  name="firstName"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel className="text-xs font-medium text-foreground font-poppins">
                        {tSettings('firstName')} <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <input
                          {...field}
                          placeholder={tSettings('firstNamePlaceholder')}
                          className="mt-1 h-10 w-full rounded-full border border-border bg-white dark:bg-card px-4 text-sm font-normal text-foreground outline-none transition-all focus:border-primary placeholder:text-muted-foreground"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  name="lastName"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel className="text-xs font-medium text-foreground font-poppins">
                        {tSettings('lastName')} <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <input
                          {...field}
                          placeholder={tSettings('lastNamePlaceholder')}
                          className="mt-1 h-10 w-full rounded-full border border-border bg-white dark:bg-card px-4 text-sm font-normal text-foreground outline-none transition-all focus:border-primary placeholder:text-muted-foreground"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Telegram Username row */}
              <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
                <FormField
                  name="telegramUsername"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel className="text-xs font-medium text-foreground font-poppins">
                        {tSettings('telegramUsername')}
                      </FormLabel>
                      <FormControl>
                        <input
                          {...field}
                          placeholder={tSettings('telegramPlaceholder')}
                          className="mt-1 h-10 w-full rounded-full border border-border bg-white dark:bg-card px-4 text-sm font-normal text-foreground outline-none transition-all focus:border-primary placeholder:text-muted-foreground"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex-1 hidden sm:block" />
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
                  disabled={updateMutation.isPending}
                  className="flex items-center gap-2 rounded-3xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {updateMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  {tSettings('saveChanges')}
                </button>
              </div>

              <div className="w-full">
                <FormAlert error={updateMutation.error} />
              </div>
            </form>
          </FormProvider>
        </div>
      </DialogContent>
    </Dialog>
  )
}
