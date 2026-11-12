'use client'

import React from 'react'
import { AccountSettingsTab } from '@/components/settings/AccountSettingsTab'

const CARD_CLASSES =
  'w-full max-w-6xl rounded-[24px] bg-card border border-border shadow-xs px-6 sm:px-12 py-8'

export default function SettingsPage() {
  return (
    <div className="flex h-full flex-col gap-5 px-4 sm:px-8 pt-1">
      <AccountSettingsTab cardClass={CARD_CLASSES} />
    </div>
  )
}
