'use client'

import React, { useState } from 'react'
import { UserRound, ShieldCheck, LockKeyhole, Pen } from 'lucide-react'
import { useAuthStore } from '@/store/auth.store'
import { useTranslations } from 'next-intl'
import { formatRole } from '@/lib/i18n/formatters'
import { EditProfileModal } from './EditProfileModal'
import { ChangePasswordModal } from './ChangePasswordModal'

interface AccountSettingsTabProps {
  cardClass?: string
}

export function AccountSettingsTab({ cardClass = '' }: AccountSettingsTabProps) {
  const tSettings = useTranslations('Settings')
  const tEnums = useTranslations('Enums')
  const user = useAuthStore((s) => s.user)
  const [showEditProfile, setShowEditProfile] = useState(false)
  const [showChangePassword, setShowChangePassword] = useState(false)

  const fullName = user
    ? [user.firstName, user.middleName, user.lastName].filter(Boolean).join(' ')
    : '—'

  const baseCard = 'w-full max-w-6xl rounded-3xl bg-card border border-border shadow-xs px-12 py-9 text-card-foreground'

  return (
    <div className="flex flex-col gap-8">
      {/* Card 1: Profile Information */}
      <div className={cardClass || baseCard}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <UserRound className="h-6 w-6 text-foreground" strokeWidth={2} />
            <h2 className="text-lg font-semibold text-foreground leading-7 font-poppins">
              {tSettings('profileInformation')}
            </h2>
          </div>
          <button
            onClick={() => setShowEditProfile(true)}
            className="flex items-center gap-2 rounded-3xl bg-secondary hover:bg-secondary-hover border border-border px-4 py-2 text-sm font-medium text-foreground transition-all active:scale-[0.98] cursor-pointer"
          >
            <Pen className="h-4 w-4 text-muted-foreground" strokeWidth={2} />
            {tSettings('edit')}
          </button>
        </div>

        <div className="mt-[45px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider font-poppins">
              {tSettings('fullName')}
            </span>
            <span className="text-sm font-medium text-foreground leading-5 font-sans">
              {fullName}
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider font-poppins">
              {tSettings('email')}
            </span>
            <span className="text-sm font-medium text-foreground leading-5 font-sans">
              {user?.email ?? '—'}
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider font-poppins">
              {tSettings('telegram')}
            </span>
            <span className="text-sm font-medium text-foreground leading-5 font-sans">
              {user?.telegramUsername ? `@${user.telegramUsername.replace(/^@/, '')}` : '—'}
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider font-poppins">
              {tSettings('role')}
            </span>
            <span className="text-sm font-medium text-foreground leading-5 font-sans">
              {user?.role ? formatRole(user.role, tEnums) : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Card 2: Security & Access */}
      <div className={cardClass || baseCard}>
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-6 w-6 text-foreground" strokeWidth={2} />
          <h2 className="text-lg font-semibold text-foreground leading-7 font-poppins">
            {tSettings('securityAccess')}
          </h2>
        </div>

        <div className="mt-[41px] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-full">
              <LockKeyhole className="h-6 w-6 text-foreground" strokeWidth={2} />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-medium text-foreground leading-5 font-sans">
                {tSettings('passwordManagement')}
              </span>
            </div>
          </div>
          <button
            onClick={() => setShowChangePassword(true)}
            className="rounded-3xl bg-primary hover:bg-primary-hover px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all active:scale-[0.98] shadow-xs cursor-pointer"
          >
            {tSettings('changePassword')}
          </button>
        </div>
      </div>

      {showEditProfile && (
        <EditProfileModal isOpen={showEditProfile} onClose={() => setShowEditProfile(false)} />
      )}
      {showChangePassword && (
        <ChangePasswordModal isOpen={showChangePassword} onClose={() => setShowChangePassword(false)} />
      )}
    </div>
  )
}
