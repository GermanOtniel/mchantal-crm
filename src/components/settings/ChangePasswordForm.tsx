import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { PasswordInput } from '@/components/ui/password-input'
import { Label } from '@/components/ui/label'
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '@/lib/schemas/auth'
import { changePassword, getApiErrorMessage } from '@/lib/api/auth'
import { cn } from '@/lib/utils'

export function ChangePasswordForm() {
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    shouldUseNativeValidation: false,
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })

  async function onSubmit(values: ChangePasswordFormValues) {
    setSuccessMessage(null)
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      })
      toast.success('Contraseña actualizada correctamente')
      setSuccessMessage('Tu contraseña se actualizó correctamente.')
      reset()
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          'No se pudo actualizar la contraseña. Intenta de nuevo.',
        ),
      )
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="currentPassword">Contraseña actual</Label>
        <PasswordInput
          id="currentPassword"
          autoComplete="current-password"
          placeholder="Ingresa tu contraseña actual"
          aria-invalid={!!errors.currentPassword}
          className={cn('bg-white', errors.currentPassword && 'border-destructive')}
          {...register('currentPassword')}
        />
        {errors.currentPassword && (
          <p className="text-xs text-destructive">{errors.currentPassword.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="newPassword">Nueva contraseña</Label>
        <PasswordInput
          id="newPassword"
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          aria-invalid={!!errors.newPassword}
          className={cn('bg-white', errors.newPassword && 'border-destructive')}
          {...register('newPassword')}
        />
        {errors.newPassword && (
          <p className="text-xs text-destructive">{errors.newPassword.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Confirmar nueva contraseña</Label>
        <PasswordInput
          id="confirmPassword"
          autoComplete="new-password"
          placeholder="Repite tu nueva contraseña"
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
        className="h-10 bg-brand-primary text-white hover:bg-brand-primary-hover"
      >
        {isSubmitting ? 'Guardando…' : 'Actualizar contraseña'}
      </Button>

      {successMessage && (
        <p className="text-xs text-green-600">{successMessage}</p>
      )}
    </form>
  )
}