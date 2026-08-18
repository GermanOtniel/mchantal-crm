import { useParams } from 'react-router-dom'

export function LeadAttendPage() {
  const { id } = useParams<{ id: string }>()
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-text-base">Atender lead</h1>
      <div className="rounded-lg border border-dashed border-surface-border bg-surface-card p-10 text-center">
        <p className="text-sm text-text-muted">
          Vista de atención (chat, resumen, timeline, reasignación y estatus) — próxima iteración.
        </p>
        <p className="mt-2 text-xs text-text-muted">Lead ID: <code>{id}</code></p>
      </div>
    </div>
  )
}