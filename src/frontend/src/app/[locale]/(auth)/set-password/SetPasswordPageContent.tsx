'use client'

import { useSearchParams } from 'next/navigation'
import ResetPasswordForm from '@/components/auth/ResetPasswordForm'

export default function SetPasswordPageContent() {
  const searchParams = useSearchParams()
  const email = searchParams.get('email') || ''
  const resetToken = searchParams.get('token') || ''

  if (!email || !resetToken) {
    return (
      <div className="text-center py-8">
        <p className="text-sm text-red-500 font-medium">Invalid or missing activation link.</p>
        <p className="text-xs text-gray-500 mt-2">
          Please check your email for the complete activation link.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-foreground leading-tight tracking-tight">
          Create new password
        </h1>
        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
          For Your security, please create a new password.
        </p>
      </div>
      <ResetPasswordForm
        email={email}
        resetToken={resetToken}
        passwordLabel="New password"
        confirmPasswordLabel="Confirm password"
        buttonLabel="Update Password"
        showRequirements
      />
    </div>
  )
}
