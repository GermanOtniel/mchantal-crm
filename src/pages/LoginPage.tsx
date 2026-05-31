import { AuthLayout } from '@/components/auth/AuthLayout'
import { LoginForm } from '@/components/auth/LoginForm'

export function LoginPage() {
  return (
    <AuthLayout
      title="BienvenidX a Madame Chantal"
      subtitle="Accede al CRM para gestionar leads y clientes de Madame Chantal."
    >
      <LoginForm />
    </AuthLayout>
  )
}
