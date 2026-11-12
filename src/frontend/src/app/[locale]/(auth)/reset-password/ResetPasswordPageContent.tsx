'use client'

import { useSearchParams } from 'next/navigation'
import ResetPasswordForm from '@/components/auth/ResetPasswordForm'

interface ResetPasswordPageContentProps {
  title: string
  subtitle: string
  buttonLabel: string
}

export default function ResetPasswordPageContent({
  title,
  subtitle,
  buttonLabel,
}: ResetPasswordPageContentProps) {
  const searchParams = useSearchParams()
  const email = searchParams.get('email') || ''
  const resetToken = searchParams.get('token') || ''

  if (!email || !resetToken) {
    return (
      <div className="text-center py-8">
        <p className="text-sm text-red-500 font-medium">Invalid or missing reset link.</p>
        <p className="text-xs text-gray-500 mt-2">
          Please check your email for the complete reset link.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-foreground leading-tight tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{subtitle}</p>
      </div>
      <ResetPasswordForm
        email={email}
        resetToken={resetToken}
        passwordLabel="New password"
        confirmPasswordLabel="Confirm password"
        buttonLabel={buttonLabel}
        showRequirements
      />
    </div>
  )
}
