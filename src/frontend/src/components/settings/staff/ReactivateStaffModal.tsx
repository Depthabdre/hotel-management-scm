'use client'

import React from 'react'
import { User } from '@/types/user'
import { useUpdateUserMutation } from '@/hooks/useUsers'
import { useToastStore } from '@/store/toast.store'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { AlertCircle } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { formatApiError, formatRole } from '@/lib/i18n/formatters'

interface ReactivateStaffModalProps {
  isOpen: boolean
  onClose: () => void
  user: User
}

export function ReactivateStaffModal({
  isOpen,
  onClose,
  user,
}: ReactivateStaffModalProps) {
  const locale = useLocale()
  const tStaff = useTranslations('Staff')
  const tEnums = useTranslations('Enums')
  const tToasts = useTranslations('Toasts')
  const updateMutation = useUpdateUserMutation()
  const addToast = useToastStore((state) => state.addToast)

  const handleReactivate = () => {
    updateMutation.mutate(
      {
        id: user.id,
        payload: { active: true },
      },
      {
        onSuccess: () => {
          addToast(tToasts('staffReactivated', { name: `${user.firstName} ${user.lastName}` }), 'success')
          onClose()
        },
        onError: (err: unknown) => {
          const message = formatApiError(err, locale)
          addToast(message, 'error')
        },
      }
    )
  }

  const fullName = `${user.firstName} ${user.lastName}`

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="bg-card text-card-foreground w-full max-w-[92vw] sm:max-w-[460px] p-6 sm:p-7 rounded-[24px] border border-border shadow-xl">
        <div className="flex flex-col items-center text-center gap-1.5 pt-1">
          <DialogHeader className="flex flex-col items-center gap-1">
            <DialogTitle className="text-lg font-semibold text-foreground tracking-tight text-center font-poppins">
              {tStaff('reactivateStaffTitle')}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground text-center">
              {tStaff('reactivateStaffDesc', { name: fullName })}
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* User Details */}
        <div className="mt-4 flex flex-col gap-2 text-sm font-sans text-left bg-secondary/40 p-4 rounded-xl border border-border/50">
          <div className="flex items-center justify-start gap-3">
            <span className="text-muted-foreground font-normal w-[65px] shrink-0">{tStaff('role')}:</span>
            <span className="text-foreground font-medium font-sans">
              {formatRole(user.role, tEnums)}
            </span>
          </div>

          <div className="flex items-center justify-start gap-3">
            <span className="text-muted-foreground font-normal w-[65px] shrink-0">{tStaff('email')}:</span>
            <span className="text-foreground font-medium font-sans truncate max-w-[280px]">
              {user.email}
            </span>
          </div>

          <div className="flex items-center justify-start gap-3">
            <span className="text-muted-foreground font-normal w-[65px] shrink-0">{tStaff('status')}:</span>
            <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-destructive/10 border border-destructive/20 text-destructive text-xs font-semibold select-none">
              {tStaff('deactivated')}
            </span>
          </div>
        </div>

        {/* Info Card */}
        <div className="mt-4 bg-primary-hover/20 dark:bg-primary/20 border border-[#D9F99D] dark:border-primary/40 rounded-2xl p-4 text-left font-sans">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="size-5 text-foreground shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-foreground leading-snug">
                {tStaff('info')}
              </span>
              <p className="text-sm font-normal text-muted-foreground leading-relaxed">
                {tStaff('reactivateInfo')}
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex items-center justify-end gap-3 font-sans">
          <button
            type="button"
            onClick={onClose}
            disabled={updateMutation.isPending}
            className="h-11 flex-1 rounded-full bg-secondary text-foreground text-sm font-semibold hover:bg-secondary-hover transition-all duration-150 active:scale-[0.98] cursor-pointer flex items-center justify-center border border-border"
          >
            {tStaff('cancel')}
          </button>
          <button
            type="button"
            onClick={handleReactivate}
            disabled={updateMutation.isPending}
            className="h-11 flex-1 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary-hover transition-all duration-150 active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50 flex items-center justify-center"
          >
            {tStaff('confirmReactivate')}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
