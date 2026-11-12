'use client'

import React, { ReactNode } from 'react'

interface SettingsLayoutProps {
  children: ReactNode
}

export default function SettingsLayout({ children }: SettingsLayoutProps) {
  return (
    <div className="h-full overflow-y-auto">
      {children}
    </div>
  )
}
