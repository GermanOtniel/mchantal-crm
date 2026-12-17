import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { fetchWhatsappMetaUsage, fetchWhatsappUsage } from '@/lib/api/analytics'
import { Skeleton } from '@/components/ui/skeleton'

function currentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function monthRangeIso(month: string): { from: string; to: string } {
  const [y, m] = month.split('-').map(Number)
  const from = new Date(Date.UTC(y, m - 1, 1)).toISOString().slice(0, 10)
  const to = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10) // último día del mes
  return { from, to }
}

function Counter({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-surface-border bg-surface-muted/20 px-3 py-2">
      <p className="text-[11px] font-medium tracking-wide text-text-muted uppercase">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-text-primary">{value}</p>
      {hint && <p className="text-[11px] text-text-muted">{hint}</p>}
    </div>
  )
}

/**
 * Bloque "WhatsApp: mensajería y costo" (Fase 3). El mes se resuelve en el
 * backend; aquí sólo lo seleccionamos (default: mes en curso). El tile de Meta
 * usa pricing_analytics (datos OFICIALES); si no está disponible, se oculta.
 */
export function WhatsappUsageBlock() {
  const [month, setMonth] = useState(currentMonth)
  const { from, to } = monthRangeIso(month)

  const usageQuery = useQuery({
    queryKey: ['analytics', 'whatsapp-usage', month],
    queryFn: () => fetchWhatsappUsage({ month }),
  })

  const metaQuery = useQuery({
    queryKey: ['analytics', 'whatsapp-meta-usage', month],
    queryFn: () => fetchWhatsappMetaUsage({ from, to }),
    retry: false,
  })

  const usage = usageQuery.data

  return (
    <div className="overflow-hidden rounded-xl border border-surface-border bg-surface-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-border px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-text-primary">WhatsApp: mensajería y costo</h2>
          <p className="text-xs text-text-muted">
            Mensajes enviados por el CRM en {month}. Estimación con el rate card MXN vigente (oct-2026); la factura de Meta manda.
          </p>
        </div>
        <input
          type="month"
          aria-label="Mes a consultar"
          className="h-9 rounded-md border border-surface-border bg-surface-muted/20 px-2 text-sm"
          value={month}
          max={currentMonth()}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
        />
      </div>

      {usageQuery.isLoading ? (
        <div className="grid gap-3 p-4 sm:grid-cols-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : usageQuery.isError ? (
        <p className="px-4 py-6 text-sm text-text-muted">
          No se pudieron cargar los contadores de WhatsApp.
        </p>
      ) : usage ? (
        <div className="space-y-4 p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Counter
              label="Enviados"
              value={usage.outbound.sent.toLocaleString('es-MX')}
              hint={`${usage.outbound.delivered.toLocaleString('es-MX')} entregados`}
            />
            <Counter
              label="Con costo (Meta)"
              value={usage.outbound.charged.toLocaleString('es-MX')}
              hint={`${usage.outbound.free.toLocaleString('es-MX')} dentro del tier gratis · ${usage.outbound.unclassified.toLocaleString('es-MX')} sin clasificar`}
            />
            <Counter
              label="Costo estimado"
              value={`MX$ ${usage.spendEstimate.mxn.toFixed(2)}`}
              hint={`${usage.templates.delivered.toLocaleString('es-MX')} plantillas entregadas (${usage.templates.charged.toLocaleString('es-MX')} cobradas)`}
            />
          </div>

          {usage.spendEstimate.byCategory.length > 0 && (
            <ul className="flex flex-wrap gap-2 text-xs">
              {usage.spendEstimate.byCategory.map((c) => (
                <li
                  key={c.category}
                  className="rounded-full border border-surface-border bg-surface-muted/30 px-2.5 py-1 text-text-muted"
                >
                  {c.category}: {c.count.toLocaleString('es-MX')}
                  {c.mxn != null && <> · MX$ {c.mxn.toFixed(2)}</>}
                </li>
              ))}
            </ul>
          )}

          {metaQuery.data && (
            <div className="rounded-lg border border-surface-border bg-surface-muted/20 p-3 text-xs text-text-muted">
              <p className="font-medium text-text-primary">
                Consumo oficial de Meta ({month})
              </p>
              <p>
                {metaQuery.data.volume.toLocaleString('es-MX')} mensajes entregados · costo
                reportado: <span className="tabular-nums">{metaQuery.data.cost.toFixed(2)}</span> (moneda
                de la cuenta). Incluye tráfico externo al CRM.
              </p>
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
