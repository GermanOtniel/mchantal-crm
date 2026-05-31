import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { Label } from '@/components/ui/label'
import { loginSchema, type LoginFormValues } from '@/lib/schemas/auth'
import { getApiErrorMessage, login as loginUser } from '@/lib/api/auth'
import { useAuthStore } from '@/store/authStore'
import { cn } from '@/lib/utils'
import { ForgotPasswordDialog } from '@/components/auth/ForgotPasswordDialog'

export function LoginForm() {
  const [forgotOpen, setForgotOpen] = useState(false)
  const navigate = useNavigate()
  const setSession = useAuthStore((s) => s.setSession)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    shouldUseNativeValidation: false,
    defaultValues: { email: '', password: '' },
  })

  async function onSubmit(values: LoginFormValues) {
    try {
      const result = await loginUser({
        email: values.email,
        password: values.password,
      })

      setSession(
        {
          id: result.user.id,
          name: result.user.fullName,
          email: result.user.email,
          role: 'user',
        },
        result.accessToken,
      )
      toast.success('Sesión iniciada')
      navigate('/')
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo iniciar sesión. Verifica tus datos.'),
      )
    }
  }

  return (
    <>
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="email">Correo electrónico</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="tu@correo.com"
          aria-invalid={!!errors.email}
          className={cn('bg-white', errors.email && 'border-destructive')}
          {...register('email')}
        />
        {errors.email && (
          <p className="text-xs text-destructive">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Contraseña</Label>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          placeholder="••••••••"
          aria-invalid={!!errors.password}
          className={cn('bg-white', errors.password && 'border-destructive')}
          {...register('password')}
        />
        {errors.password && (
          <p className="text-xs text-destructive">{errors.password.message}</p>
        )}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setForgotOpen(true)}
            className="text-sm text-brand-secondary-text hover:underline"
          >
            ¿Olvidaste tu contraseña?
          </button>
        </div>
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-10 w-full bg-brand-primary text-white hover:bg-brand-primary-hover"
      >
        {isSubmitting ? 'Entrando…' : 'Iniciar sesión'}
      </Button>

      <p className="text-center text-sm text-text-muted">
        ¿No tienes cuenta?{' '}
        <Link
          to="/register"
          className="font-medium text-brand-secondary-text hover:underline"
        >
          Regístrate
        </Link>
      </p>

    </form>

    <ForgotPasswordDialog open={forgotOpen} onOpenChange={setForgotOpen} />
    </>
  )
}
