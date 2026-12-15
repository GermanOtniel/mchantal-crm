import { AlertTriangle, Clock, Info } from 'lucide-react'
import type { CustomerWindow } from '@/lib/api/leads'
import { cn } from '@/lib/utils'
import { formatRemaining, useWindowClock, type WindowState } from '@/lib/whatsapp/window'

interface MessagingWindowBannerProps {
  window: CustomerWindow
  className?: string
}

/**
 * Aviso de la ventana de servicio de 24 h de WhatsApp (Meta). Se apoya en el
 * `messagingWindow` derivado del API; el contador se recalcula en cliente cada
 * 30 s para que el aviso pase a "cerrada" sin esperar un refetch.
 */
export function MessagingWindowBanner({ window, className }: MessagingWindowBannerProps) {
  const { state, remaining } = useWindowClock(window)
  const left = formatRemaining(remaining)
  const { icon: Icon, tone, text } = describe(state, left)

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex shrink-0 items-start gap-2 border-t px-3 py-2 text-xs sm:px-4',
        tone,
        className,
      )}
    >
      <Icon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <p className="min-w-0">{text}</p>
    </div>
  )
}

function describe(state: WindowState, left: string) {
  switch (state) {
    case 'open':
      return {
        icon: Clock,
        tone: 'border-surface-border bg-surface-card text-text-muted',
        text: `Ventana de WhatsApp abierta: puedes responder libremente. Cierra en ${left}.`,
      }
    case 'closing':
      return {
        icon: AlertTriangle,
        tone: 'border-amber-200 bg-amber-50 text-amber-800',
        text: `La ventana cierra en ${left}. Después solo podrás contactar al lead con una plantilla.`,
      }
    case 'closed':
      return {
        icon: AlertTriangle,
        tone: 'border-red-200 bg-red-50 text-red-700',
        text: 'La ventana de 24 h se cerró. Solo puedes contactar al lead con una plantilla aprobada por Meta.',
      }
    case 'never':
    default:
      return {
        icon: Info,
        tone: 'border-amber-200 bg-amber-50 text-amber-800',
        text: 'El contacto no ha iniciado conversación. WhatsApp no permite escribirle sin una plantilla.',
      }
  }
}
