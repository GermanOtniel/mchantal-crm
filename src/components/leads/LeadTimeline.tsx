import type { LeadEvent } from '@/lib/api/leads'
import { formatRelativeTime } from '@/lib/formatRelativeTime'
import {
  ArrowRightLeft,
  CheckCheck,
  Forward,
  MessageSquare,
  UserPlus,
  type LucideIcon,
} from 'lucide-react'

const STATUS_LABELS: Record<string, string> = {
  new: 'Nuevo',
  in_progress: 'En progreso',
  on_hold: 'En espera',
  qualified: 'Calificado',
  disqualified: 'Descartado',
}

interface LeadTimelineProps {
  events: LeadEvent[]
}

function transitionText(event: LeadEvent): string | null {
  if (event.type === 'reassignment') {
    const from = event.fromValue ?? 'Sin asignar'
    const to = event.toValue ?? 'Sin asignar'
    return `${from} → ${to}`
  }
  if (event.type === 'status_change') {
    const from = (event.fromValue && STATUS_LABELS[event.fromValue]) ?? event.fromValue ?? ''
    const to = (event.toValue && STATUS_LABELS[event.toValue]) ?? event.toValue ?? ''
    return `${from} → ${to}`
  }
  return null
}

type EventMeta = {
  title: string
  Icon: LucideIcon
}

function metaFor(event: LeadEvent): EventMeta {
  switch (event.type) {
    case 'status_change':
      return { title: 'Estatus cambiado', Icon: ArrowRightLeft }
    case 'reassignment':
      return { title: 'Reasignado', Icon: Forward }
    case 'needs_reply_cleared':
      return { title: 'Marcado como atendido', Icon: CheckCheck }
    case 'enrolled':
      return { title: 'Inscrito', Icon: UserPlus }
    case 'message_milestone':
      return { title: 'Mensaje', Icon: MessageSquare }
  }
}

/**
 * Línea de tiempo vertical de eventos del lead. Renderiza los eventos en el
 * orden recibido (la API los devuelve DESC, más reciente primero).
 */
export function LeadTimeline({ events }: LeadTimelineProps) {
  if (events.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-2 py-6 text-center"
        data-testid="lead-timeline-empty"
      >
        <MessageSquare className="size-5 text-text-muted" aria-hidden />
        <p className="text-sm text-text-muted">Sin actividad registrada.</p>
      </div>
    )
  }

  return (
    <ol className="flex flex-col">
      {events.map((event, idx) => {
        const { title, Icon } = metaFor(event)
        const transition = transitionText(event)
        const isLast = idx === events.length - 1

        return (
          <li
            key={event.id}
            className="relative flex gap-3 pb-4 last:pb-0"
          >
            {/* Línea conectora */}
            {!isLast && (
              <span
                aria-hidden
                className="absolute left-[11px] top-6 bottom-0 w-px bg-surface-border"
              />
            )}
            <span className="mt-0.5 shrink-0 rounded-full bg-surface-card p-1 text-text-muted ring-1 ring-surface-border">
              <Icon className="size-3" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-text-base">
                  {title}
                </span>
                <time
                  dateTime={event.createdAt}
                  className="shrink-0 text-xs text-text-muted"
                >
                  {formatRelativeTime(event.createdAt)}
                </time>
              </div>
              {transition && (
                <div className="mt-0.5 text-xs text-text-base">{transition}</div>
              )}
              {event.reason && (
                <div className="mt-0.5 text-xs text-text-muted">
                  {event.reason}
                </div>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}