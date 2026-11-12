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
import { TriangleAlert, AlertCircle } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { formatApiError, formatRole } from '@/lib/i18n/formatters'

interface DeactivateStaffModalProps {
  isOpen: boolean
  onClose: () => void
  user: User
}

export function DeactivateStaffModal({
  isOpen,
  onClose,
  user,
}: DeactivateStaffModalProps) {
  const locale = useLocale()
  const tStaff = useTranslations('Staff')
  const tEnums = useTranslations('Enums')
  const tToasts = useTranslations('Toasts')
  const updateMutation = useUpdateUserMutation()
  const addToast = useToastStore((state) => state.addToast)

  const handleDeactivate = () => {
    updateMutation.mutate(
      {
        id: user.id,
        payload: { active: false },
      },
      {
        onSuccess: () => {
          addToast(tToasts('staffDeactivated', { name: `${user.firstName} ${user.lastName}` }), 'success')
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
        <div className="flex flex-col items-center text-center gap-3">
          {/* Top Warning Icon */}
          <TriangleAlert className="size-10 text-destructive shrink-0" strokeWidth={2.2} />

          <DialogHeader className="flex flex-col items-center gap-1">
            <DialogTitle className="text-lg font-semibold text-foreground tracking-tight text-center font-poppins">
              {tStaff('deactivateStaffTitle')}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground text-center">
              {tStaff('deactivateStaffDesc', { name: fullName })}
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
        </div>

        {/* Info Card */}
        <div className="mt-4 bg-destructive/10 border border-destructive/20 rounded-2xl p-4 flex flex-col gap-1.5 text-left font-sans">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-5 text-destructive shrink-0" />
            <span className="font-medium text-xs text-destructive leading-normal">
              {tStaff('deactivateWarning')}
            </span>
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
            onClick={handleDeactivate}
            disabled={updateMutation.isPending}
            className="h-11 flex-1 rounded-full bg-destructive text-destructive-foreground text-sm font-semibold hover:bg-destructive/90 transition-all duration-150 active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50 flex items-center justify-center"
          >
            {tStaff('confirmDeactivate')}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
