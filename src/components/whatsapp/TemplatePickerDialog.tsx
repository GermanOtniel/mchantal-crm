import { useEffect, useMemo, useState } from 'react'
import { RefreshCw, SendHorizonal, Loader2, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api/auth'
import { usePermission } from '@/hooks/usePermission'
import { PERMISSIONS } from '@/lib/rbac/permissions'
import { useTemplates, useSyncTemplates } from '@/hooks/useTemplates'
import { useSendTemplate } from '@/hooks/useSendTemplate'
import { bodyPlaceholders, substituteByToken } from '@/lib/whatsapp/templates'
import { cn } from '@/lib/utils'
import type { TemplateItem } from '@/lib/api/whatsapp'
import type { TemplateLock } from '@/lib/api/leads'

interface TemplatePickerDialogProps {
  open: boolean
  onClose: () => void
  conversationId: string
  leadId?: string
  templateLock?: TemplateLock
}

/** Costo de Meta por mensaje entregado fuera de ventana (rate card oct-2026, MXN). */
function costLabel(category: string): string {
  return category === 'MARKETING' ? '$0.73' : '$0.16'
}

function lockStatus(lock: TemplateLock | undefined): { label: string; tone: string; canSend: boolean } {
  if (!lock) return { label: 'Disponible', tone: 'text-text-muted', canSend: true }
  if (lock.dailyRemaining === 0) {
    return { label: 'Tope diario de plantillas alcanzado: intenta mañana', tone: 'text-red-600', canSend: false }
  }
  if (lock.blocked && lock.cooldownExpiresAt) {
    const remaining = new Date(lock.cooldownExpiresAt).getTime() - Date.now()
    if (remaining > 0) {
      const hours = Math.floor(remaining / 3_600_000)
      const minutes = Math.floor((remaining % 3_600_000) / 60_000)
      return { label: `Disponible en ${hours} h ${minutes} min (cooldown por lead)`, tone: 'text-amber-600', canSend: false }
    }
  }
  return { label: 'Disponible', tone: 'text-text-muted', canSend: true }
}

/**
 * Selector de plantilla aprobada para re-engagement de lead vencido con el
 * candado de costo: lista APORVED+sported, variables por {{token}}, preview en
 * vivo, aviso de costo y bloqueo por cooldown/tope diario. Sync manual para
 * admins (`whatsapp_templates.manage`).
 */
export function TemplatePickerDialog({ open, onClose, conversationId, leadId, templateLock }: TemplatePickerDialogProps) {
  const { data: templates, isLoading } = useTemplates()
  const syncTemplates = useSyncTemplates()
  const sendTemplate = useSendTemplate(conversationId, leadId)
  const canSync = usePermission(PERMISSIONS.WHATSAPP_TEMPLATES_MANAGE)
  const [selected, setSelected] = useState<TemplateItem | null>(null)
  const [values, setValues] = useState<Record<string, string>>({})

  useEffect(() => {
    if (open) {
      setSelected(null)
      setValues({})
    }
  }, [open])

  const placeholders = useMemo(() => bodyPlaceholders(selected?.bodyText ?? null), [selected])
  const preview = selected ? substituteByToken(selected.bodyText, fillEmptyEntries(values, placeholders)) : null
  const status = lockStatus(templateLock)
  const missingFill = placeholders.some((p) => String(values[p] ?? '').trim() === '')

  if (!open) return null

  const list = templates ?? []

  function handleSend() {
    if (!selected) return
    const ordered = placeholders.map((token) => values[token] ?? '')
    const variables = selected.parameterFormat.toUpperCase() === 'NAMED'
      ? Object.fromEntries(placeholders.map((token) => [token, values[token] ?? '']))
      : ordered
    sendTemplate.mutate(
      { templateId: selected.id, variables },
      {
        onSuccess: () => {
          toast.success('Plantilla enviada. Esperando respuesta para reabrir la ventana.')
          onClose()
        },
        onError: (error) => {
          toast.error(getApiErrorMessage(error, 'No se pudo enviar la plantilla.'))
        },
      },
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" data-testid="template-picker-overlay">
      <div
        className="flex max-h-[90dvh] w-full max-w-lg flex-col gap-3 rounded-t-xl border border-surface-border bg-surface-card p-4 sm:rounded-xl"
        role="dialog"
        aria-label="Enviar plantilla de WhatsApp"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-text-base">Enviar plantilla</p>
            <p className="text-xs text-text-muted">El re-engagement con plantilla tiene costo por mensaje entregado.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-text-muted hover:text-text-base"
            aria-label="Cerrar selector de plantillas"
          >
            Cancelar
          </button>
        </div>

        {canSync && (
          <button
            type="button"
            className="flex items-center gap-1.5 self-start rounded-md border border-surface-border px-2.5 py-1.5 text-xs text-text-muted hover:bg-surface-hover"
            onClick={() => {
              syncTemplates.mutate(undefined, {
                onSuccess: (r) => toast.success(`Plantillas sincronizadas: ${r.synced}`),
                onError: (e) => toast.error(getApiErrorMessage(e, 'No se pudo sincronizar con Meta.')),
              })
            }}
            disabled={syncTemplates.isPending}
          >
            {syncTemplates.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
            Sincronizar con Meta
          </button>
        )}

        {isLoading && <p className="text-xs text-text-muted">Cargando plantillas…</p>}

        {!isLoading && list.length === 0 && (
          <p className="rounded-lg border border-surface-border bg-surface-hover p-3 text-xs text-text-muted">
            No hay plantillas aprobadas sincronizadas.{' '}
            {canSync ? 'Usa "Sincronizar con Meta" o crea la plantilla en WhatsApp Manager.' : 'Pide a un administrador sincronizar las plantillas.'}
          </p>
        )}

        {!isLoading && list.length > 0 && (
          <div className="flex max-h-40 flex-col gap-1 overflow-y-auto">
            {list.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => { setSelected(t); setValues({}) }}
                className={cn(
                  'flex items-start gap-2 rounded-lg border p-2 text-left text-xs transition-colors',
                  selected?.id === t.id ? 'border-brand-primary bg-brand-primary/5' : 'border-surface-border hover:bg-surface-hover',
                )}
              >
                <FileText className="mt-0.5 size-4 shrink-0 text-text-muted" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-text-base">{t.name}</p>
                  <p className="truncate text-text-muted">
                    {t.category} · {t.language} · costo ≈ {costLabel(t.category)} por entrega
                    {t.variablesCount > 0 ? ` · ${t.variablesCount} variable(s)` : ''}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

        {selected && (
          <div className="flex flex-col gap-2 rounded-lg border border-surface-border bg-surface-hover p-3">
            <p className="text-xs font-medium text-text-base">Variables ({selected.parameterFormat})</p>
            {placeholders.length === 0 && <p className="text-xs text-text-muted">Plantilla sin variables: envío directo.</p>}
            {placeholders.map((token) => (
              <input
                key={token}
                type="text"
                value={values[token] ?? ''}
                onChange={(e) => setValues((v) => ({ ...v, [token]: e.target.value }))}
                placeholder={`Valor para {{${token}}}`}
                aria-label={`Valor para {{${token}}}`}
                className="min-h-[36px] rounded-md border border-surface-border bg-surface-card px-2.5 py-1.5 text-sm"
              />
            ))}
            {preview != null && (
              <div className="rounded-lg border border-surface-border border-dashed bg-surface-card p-2.5">
                <p className="mb-1 text-[10px] uppercase tracking-wide text-text-muted">Preview</p>
                {selected.headerText && <p className="text-sm font-semibold text-text-base">{selected.headerText}</p>}
                <p className="whitespace-pre-wrap text-sm text-text-base">{preview}</p>
                {selected.footerText && <p className="mt-1 text-[10px] text-text-muted">{selected.footerText}</p>}
              </div>
            )}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-surface-border pt-2">
          <p data-testid="template-lock-status" className={cn('text-xs', status.tone)}>
            {status.label}
          </p>
          <button
            type="button"
            onClick={handleSend}
            disabled={!selected || missingFill || !status.canSend || sendTemplate.isPending}
            className="flex items-center gap-2 rounded-lg bg-brand-primary px-3 py-2 text-sm font-medium text-white hover:bg-brand-primary-hover disabled:opacity-50"
          >
            {sendTemplate.isPending ? <Loader2 className="size-4 animate-spin" /> : <SendHorizonal className="size-4" />}
            Enviar plantilla
          </button>
        </div>
      </div>
    </div>
  )
}

/** Deja {{token}} intacto en el preview cuando el input está vacío. */
function fillEmptyEntries(values: Record<string, string>, placeholders: string[]): Record<string, string> {
  return Object.fromEntries(placeholders.map((token) => [token, values[token] ?? `{{${token}}}`]))
}
