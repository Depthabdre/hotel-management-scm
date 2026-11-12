import AuthLayout from '@/components/auth/AuthLayout'
import SetPasswordPageContent from './SetPasswordPageContent'

export default function SetPasswordPage() {
  return (
    <AuthLayout contentWidth={400}>
      <SetPasswordPageContent />
    </AuthLayout>
  )
}
