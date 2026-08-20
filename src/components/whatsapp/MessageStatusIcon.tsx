import {
  AlertCircle,
  Check,
  CheckCheck,
  Clock,
} from 'lucide-react'
import type { MessageDeliveryStatus } from '@/lib/api/whatsapp'
import { cn } from '@/lib/utils'

interface MessageStatusIconProps {
  status: MessageDeliveryStatus
  className?: string
}

export function MessageStatusIcon({ status, className }: MessageStatusIconProps) {
  const iconClass = cn('size-3.5 shrink-0', className)

  switch (status) {
    case 'pending':
      return <Clock className={cn(iconClass, 'text-white/60')} aria-label="Pendiente" />
    case 'sent':
      return <Check className={cn(iconClass, 'text-white/70')} aria-label="Enviado" />
    case 'delivered':
      return (
        <CheckCheck
          className={cn(iconClass, 'text-white/70')}
          aria-label="Entregado"
        />
      )
    case 'read':
      return (
        <CheckCheck className={cn(iconClass, 'text-sky-300')} aria-label="Leído" />
      )
    case 'failed':
      return (
        <AlertCircle
          className={cn(iconClass, 'text-red-300')}
          aria-label="Fallido"
        />
      )
    default:
      return null
  }
}