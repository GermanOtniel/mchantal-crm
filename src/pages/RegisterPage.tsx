import { AuthLayout } from '@/components/auth/AuthLayout'
import { RegisterForm } from '@/components/auth/RegisterForm'

export function RegisterPage() {
  return (
    <AuthLayout
      title="Crea tu cuenta"
      subtitle="Regístrate para empezar a usar el CRM de Madame Chantal."
    >
      <RegisterForm />
    </AuthLayout>
  )
}
