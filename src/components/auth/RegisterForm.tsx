import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { Label } from '@/components/ui/label'
import { registerSchema, type RegisterFormValues } from '@/lib/schemas/auth'
import { getApiErrorMessage, register as registerUser } from '@/lib/api/auth'
import { useAuthStore } from '@/store/authStore'
import { cn } from '@/lib/utils'

export function RegisterForm() {
  const navigate = useNavigate()
  const setSession = useAuthStore((s) => s.setSession)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    shouldUseNativeValidation: false,
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  async function onSubmit(values: RegisterFormValues) {
    try {
      const result = await registerUser({
        email: values.email,
        password: values.password,
        firstName: values.firstName,
        lastName: values.lastName,
        middleName: undefined,
        secondLastName: undefined,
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
      toast.success('Cuenta creada')
      navigate('/')
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo crear la cuenta. Intenta de nuevo.'),
      )
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="firstName">Nombre</Label>
          <Input
            id="firstName"
            type="text"
            autoComplete="given-name"
            placeholder="Nombre"
            aria-invalid={!!errors.firstName}
            className={cn('bg-white', errors.firstName && 'border-destructive')}
            {...register('firstName')}
          />
          {errors.firstName && (
            <p className="text-xs text-destructive">{errors.firstName.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="lastName">Apellido</Label>
          <Input
            id="lastName"
            type="text"
            autoComplete="family-name"
            placeholder="Apellido"
            aria-invalid={!!errors.lastName}
            className={cn('bg-white', errors.lastName && 'border-destructive')}
            {...register('lastName')}
          />
          {errors.lastName && (
            <p className="text-xs text-destructive">{errors.lastName.message}</p>
          )}
        </div>
      </div>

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
        {isSubmitting ? 'Creando cuenta…' : 'Crear cuenta'}
      </Button>

      <p className="text-center text-sm text-text-muted">
        ¿Ya tienes cuenta?{' '}
        <Link
          to="/login"
          className="font-medium text-brand-secondary-text hover:underline"
        >
          Inicia sesión
        </Link>
      </p>
    </form>
  )
}
