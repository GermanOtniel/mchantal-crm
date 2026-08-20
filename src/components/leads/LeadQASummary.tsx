import type { LeadQAItem } from '@/lib/api/leads'
import { MessageSquareText } from 'lucide-react'

interface LeadQASummaryProps {
  items: LeadQAItem[]
}

/**
 * Resumen compacto de respuestas capturadas (Q&A) para el panel derecho
 * de "Atender lead". El contenedor scrollable lo controla el padre.
 */
export function LeadQASummary({ items }: LeadQASummaryProps) {
  if (items.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-2 py-6 text-center"
        data-testid="lead-qa-empty"
      >
        <MessageSquareText className="size-5 text-text-muted" aria-hidden />
        <p className="text-sm text-text-muted">Sin respuestas capturadas.</p>
      </div>
    )
  }

  return (
    <ul className="flex flex-col divide-y divide-surface-border">
      {items.map((item) => (
        <li key={item.storeAs} className="py-2 first:pt-0 last:pb-0">
          <div className="text-xs text-text-muted">{item.prompt}</div>
          <div className="mt-0.5 text-sm text-text-base">{item.value || '—'}</div>
        </li>
      ))}
    </ul>
  )
}