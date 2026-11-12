'use client'

import React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { User, Role } from '@/types/user'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { FormAlert } from '@/components/ui/FormAlert'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  FormProvider,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form'
import { useUpdateUserMutation } from '@/hooks/useUsers'
import { useAuthStore } from '@/store/auth.store'
import { useToastStore } from '@/store/toast.store'
import {
  editStaffSchema,
  type EditStaffFormData,
} from '@/lib/validations/staff'

import { useLocale, useTranslations } from 'next-intl'
import { formatApiError, formatRole } from '@/lib/i18n/formatters'

interface EditStaffModalProps {
  isOpen: boolean
  onClose: () => void
  user: User
}

const ROLES: Role[] = ['OWNER', 'ADMIN', 'MANAGER', 'FRONT_DESK', 'HOUSE_KEEPING', 'ACCOUNTANT']

export function EditStaffModal({ isOpen, onClose, user }: EditStaffModalProps) {
  const locale = useLocale()
  const tStaff = useTranslations('Staff')
  const tEnums = useTranslations('Enums')
  const tToasts = useTranslations('Toasts')
  const addToast = useToastStore((state) => state.addToast)
  const currentUser = useAuthStore((state) => state.user)
  const updateUser = useAuthStore((state) => state.updateUser)
  const updateMutation = useUpdateUserMutation()
  const isPending = updateMutation.isPending
  const activeError = updateMutation.error

  const isSelf = currentUser?.id === user.id

  const form = useForm<EditStaffFormData>({
    resolver: zodResolver(editStaffSchema),
    mode: 'onSubmit',
    defaultValues: {
      firstName: user.firstName,
      middleName: user.middleName || '',
      lastName: user.lastName,
      email: user.email,
      phone: user.phone || '',
      telegramUsername: user.telegramUsername || '',
      role: user.role,
    },
  })

  const handleSubmit = (data: EditStaffFormData) => {
    updateMutation.mutate(
      {
        id: user.id,
        payload: {
          firstName: data.firstName,
          middleName: data.middleName || undefined,
          lastName: data.lastName,
          email: data.email,
          phone: data.phone || undefined,
          telegramUsername: data.telegramUsername || undefined,
          role: data.role,
        },
      },
      {
        onSuccess: (response) => {
          if (isSelf) {
            updateUser(response.data)
          }
          addToast(tToasts('staffUpdated'), 'success')
          onClose()
        },
        onError: (err: unknown) => {
          const message = formatApiError(err, locale)
          addToast(message, 'error')
        },
      },
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) { onClose(); form.reset() } }}>
      <DialogContent className="bg-card text-card-foreground w-full max-w-[95vw] sm:max-w-[600px] max-h-[90vh] overflow-y-auto p-6 sm:p-8 rounded-[24px] border border-border shadow-xl">
        <DialogHeader className="pb-4 border-b border-border">
          <DialogTitle className="text-lg font-bold tracking-tight text-foreground font-poppins">
            {tStaff('editStaffTitle')}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground font-medium mt-1">
            {tStaff('editStaffSubtitle')}
          </DialogDescription>
        </DialogHeader>

        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col gap-6 pt-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-[22px] gap-y-[19px]">
              <FormField
                name="firstName"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-1.5">
                    <FormLabel className="text-xs font-bold text-foreground uppercase tracking-wider font-poppins">
                      {tStaff('firstName')} <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder={tStaff('firstNamePlaceholder')}
                        className="w-full h-10 px-4 border border-border bg-white dark:bg-card text-foreground rounded-full text-sm font-medium outline-none focus:border-primary placeholder:text-muted-foreground"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="middleName"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-1.5">
                    <FormLabel className="text-xs font-bold text-foreground uppercase tracking-wider font-poppins">
                      {tStaff('middleName')}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder={tStaff('middleNamePlaceholder')}
                        className="w-full h-10 px-4 border border-border bg-white dark:bg-card text-foreground rounded-full text-sm font-medium outline-none focus:border-primary placeholder:text-muted-foreground"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="lastName"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-1.5">
                    <FormLabel className="text-xs font-bold text-foreground uppercase tracking-wider font-poppins">
                      {tStaff('lastName')} <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder={tStaff('lastNamePlaceholder')}
                        className="w-full h-10 px-4 border border-border bg-white dark:bg-card text-foreground rounded-full text-sm font-medium outline-none focus:border-primary placeholder:text-muted-foreground"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="phone"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-1.5">
                    <FormLabel className="text-xs font-bold text-foreground uppercase tracking-wider font-poppins">
                      {tStaff('phone')}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="tel"
                        placeholder={tStaff('phonePlaceholder')}
                        className="w-full h-10 px-4 border border-border bg-white dark:bg-card text-foreground rounded-full text-sm font-medium outline-none focus:border-primary placeholder:text-muted-foreground"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="telegramUsername"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-1.5">
                    <FormLabel className="text-xs font-bold text-foreground uppercase tracking-wider font-poppins">
                      {tStaff('telegramUsername')}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder={tStaff('telegramPlaceholder')}
                        className="w-full h-10 px-4 border border-border bg-white dark:bg-card text-foreground rounded-full text-sm font-medium outline-none focus:border-primary placeholder:text-muted-foreground"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="email"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-1.5">
                    <FormLabel className="text-xs font-bold text-foreground uppercase tracking-wider font-poppins">
                      {tStaff('email')} <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder={tStaff('emailPlaceholder')}
                        className="w-full h-10 px-4 border border-border bg-white dark:bg-card text-foreground rounded-full text-sm font-medium outline-none focus:border-primary placeholder:text-muted-foreground"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="role"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-1.5">
                    <FormLabel className="text-xs font-bold text-foreground uppercase tracking-wider font-poppins">
                      {tStaff('role')} <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={isSelf}
                      >
                        <SelectTrigger className="w-full h-10 px-4 border border-border rounded-full text-sm font-medium outline-none bg-white dark:bg-card text-foreground text-left flex justify-between items-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
                          <SelectValue placeholder={tStaff('rolePlaceholder')} />
                        </SelectTrigger>
                        <SelectContent className="bg-popover text-popover-foreground border border-border rounded-xl shadow-md">
                          <SelectGroup>
                            {ROLES.map((r) => (
                              <SelectItem key={r} value={r} className="capitalize py-2 px-4 hover:bg-secondary cursor-pointer font-poppins">
                                {formatRole(r, tEnums)}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormAlert error={activeError} />

            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isPending}
                className="bg-secondary text-foreground hover:bg-secondary-hover border border-border rounded-full px-8 h-10 text-sm font-semibold transition-colors cursor-pointer"
              >
                {tStaff('cancel')}
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="bg-primary hover:bg-primary-hover text-primary-foreground border-0 rounded-full px-8 h-10 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-70 shadow-xs"
              >
                {tStaff('updateStaff')}
              </Button>
            </div>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  )
}
