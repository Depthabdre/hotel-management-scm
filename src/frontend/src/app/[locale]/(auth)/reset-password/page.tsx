import AuthLayout from '@/components/auth/AuthLayout'
import ResetPasswordPageContent from './ResetPasswordPageContent'

export default function ResetPasswordPage() {
  return (
    <AuthLayout contentWidth={400}>
      <ResetPasswordPageContent
        title="Create new password"
        subtitle="For Your security, please create a new password."
        buttonLabel="Update Password"
      />
    </AuthLayout>
  )
}
