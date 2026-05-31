import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { PasswordInput } from '@/components/ui/password-input'
import { Label } from '@/components/ui/label'
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from '@/lib/schemas/auth'
import { getApiErrorMessage, resetPassword } from '@/lib/api/auth'
import { cn } from '@/lib/utils'

export function ResetPasswordForm() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    shouldUseNativeValidation: false,
    defaultValues: { password: '', confirmPassword: '' },
  })

  if (!token) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-sm text-destructive">
          El enlace no es válido o ha expirado. Solicita uno nuevo desde el inicio de sesión.
        </p>
        <Link
          to="/login"
          className="inline-block text-sm font-medium text-brand-secondary-text hover:underline"
        >
          Volver al inicio de sesión
        </Link>
      </div>
    )
  }

  async function onSubmit(values: ResetPasswordFormValues) {
    try {
      await resetPassword({ token: token!, newPassword: values.password })
      toast.success('Contraseña actualizada correctamente')
      navigate('/login')
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          'No se pudo restablecer la contraseña. El enlace puede haber expirado.',
        ),
      )
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="password">Nueva contraseña</Label>
        <PasswordInput
          id="password"
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          aria-invalid={!!errors.password}
          className={cn('bg-white', errors.password && 'border-destructive')}
          {...register('password')}
        />
        {errors.password && (
          <p className="text-xs text-destructive">{errors.password.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Confirmar contraseña</Label>
        <PasswordInput
          id="confirmPassword"
          autoComplete="new-password"
          placeholder="Repite tu contraseña"
          aria-invalid={!!errors.confirmPassword}
          className={cn('bg-white', errors.confirmPassword && 'border-destructive')}
          {...register('confirmPassword')}
        />
        {errors.confirmPassword && (
          <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>
        )}
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-10 w-full bg-brand-primary text-white hover:bg-brand-primary-hover"
      >
        {isSubmitting ? 'Guardando…' : 'Restablecer contraseña'}
      </Button>

      <p className="text-center text-sm text-text-muted">
        <Link
          to="/login"
          className="font-medium text-brand-secondary-text hover:underline"
        >
          Volver al inicio de sesión
        </Link>
      </p>
    </form>
  )
}
