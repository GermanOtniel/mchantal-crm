import { useEffect, useMemo, useState } from 'react'
import { Loader2, SendHorizonal, X } from 'lucide-react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api/auth'
import { useCreateTemplate, useEditTemplate } from '@/hooks/useTemplates'
import { bodyPlaceholders, substituteByToken } from '@/lib/whatsapp/templates'
import { cn } from '@/lib/utils'
import type { TemplateButtonSpec, TemplateItem } from '@/lib/api/whatsapp'

interface TemplateEditorDialogProps {
  open: boolean
  onClose: () => void
  /** Presente = modo edición; null/undefined = crear. */
  template?: TemplateItem | null
}

type ButtonDraft = { type: 'URL' | 'PHONE_NUMBER' | 'QUICK_REPLY'; text: string; url: string; phone_number: string }

const EDITABLE_STATUSES = new Set(['APPROVED', 'REJECTED', 'PAUSED'])

/** Costo de Meta por mensaje entregado fuera de ventana (rate card oct-2026, MXN). */
function categoryCost(category: string): string {
  return category === 'MARKETING' ? '≈ $0.73 por entrega' : '≈ $0.16 por entrega'
}

function slugifyName(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 512)
}

/**
 * Editor de plantillas de WhatsApp (Fase 2): crea/edita aplicando las reglas de
 * forma de Meta en vivo (nombre slug, {{1}} consecutivas + examples, header/
 * footer ≤60, ≤3 botones sin media) con preview en vivo. Crear queda PENDING
 * hasta revisión de Meta; editar una APPROVED consume la cuota de 1 edit/24 h.
 */
export function TemplateEditorDialog({ open, onClose, template }: TemplateEditorDialogProps) {
  const editing = Boolean(template)
  const isEditable = template ? EDITABLE_STATUSES.has(template.status) : true
  const [name, setName] = useState('')
  const [category, setCategory] = useState<'MARKETING' | 'UTILITY'>('UTILITY')
  const [language, setLanguage] = useState<'es' | 'es_MX'>('es')
  const [body, setBody] = useState('')
  const [examples, setExamples] = useState<Record<string, string>>({})
  const [headerText, setHeaderText] = useState('')
  const [footerText, setFooterText] = useState('')
  const [buttons, setButtons] = useState<ButtonDraft[]>([])
  const [pendingSubmit, setPendingSubmit] = useState(false)

  const createMutation = useCreateTemplate()
  const editMutation = useEditTemplate()

  useEffect(() => {
    if (!open) return
    if (template) {
      setName(template.name)
      setCategory(template.category === 'MARKETING' ? 'MARKETING' : 'UTILITY')
      setLanguage(template.language === 'es_MX' ? 'es_MX' : 'es')
      setBody(template.bodyText ?? '')
      setHeaderText(template.headerText ?? '')
      setFooterText(template.footerText ?? '')
      setButtons((template.buttons ?? []).map((b) => {
        const spec = b as Record<string, string>
        return {
          type: (spec.type as ButtonDraft['type']) ?? 'QUICK_REPLY',
          text: spec.text ?? '',
          url: spec.url ?? '',
          phone_number: spec.phone_number ?? '',
        }
      }))
    } else {
      setName('')
      setCategory('UTILITY')
      setLanguage('es')
      setBody('')
      setHeaderText('')
      setFooterText('')
      setButtons([])
    }
    setExamples({})
  }, [open, template])

  const placeholders = useMemo(() => bodyPlaceholders(body), [body])
  const examplesComplete = placeholders.every((p) => String(examples[p] ?? '').trim() !== '')
  const sequential = placeholders.every((p, i) => p === String(i + 1))
  const nameValid = editing || /^[a-z0-9_]{1,512}$/.test(name)
  const headerInvalid = headerText.length > 60 || headerText.includes('{{')
  const footerInvalid = footerText.length > 60
  const bodyInvalid = body.trim().length === 0 || body.length > 1024
  const buttonsInvalid = buttons.some((b) => {
    const text = b.text.trim()
    if (!text || text.length > 25) return true
    if (b.type === 'URL') return !/^https:\/\//.test(b.url.trim())
    if (b.type === 'PHONE_NUMBER') return !/^\+[0-9]{8,15}$/.test(b.phone_number.trim())
    return false
  })
  const canSubmit = !pendingSubmit && isEditable && nameValid && !bodyInvalid && examplesComplete && sequential && !headerInvalid && !footerInvalid && !buttonsInvalid
  const preview = examplesComplete && sequential ? substituteByToken(body, examples) : null

  if (!open) return null

  function buildPayload() {
    const orderedExamples = placeholders.map((p) => examples[p] ?? '')
    return {
      category,
      body,
      examples: orderedExamples,
      headerText: headerText.trim() || null,
      footerText: footerText.trim() || null,
      buttons: buttons.map((b) => {
        const base = { type: b.type, text: b.text.trim() }
        if (b.type === 'URL') return { ...base, url: b.url.trim() }
        if (b.type === 'PHONE_NUMBER') return { ...base, phone_number: b.phone_number.trim() }
        return base
      }) as TemplateButtonSpec[],
      ...(editing ? {} : { name: name.trim(), language }),
    }
  }

  function handleSubmit() {
    const mutation = editing
      ? editMutation.mutateAsync({ id: template!.id, payload: buildPayload() })
      : createMutation.mutateAsync(buildPayload() as Parameters<typeof createMutation.mutateAsync>[0])
    setPendingSubmit(true)
    mutation
      .then((result) => {
        toast.success(
          editing
            ? `Edición enviada a Meta (estatus: ${result.status}). Aparece el cambio cuando sincronices.`
            : `Plantilla creada (estatus: PENDING). Aparece en el picker cuando Meta la apruebe.`
        )
        onClose()
      })
      .catch((err: unknown) => {
        toast.error(getApiErrorMessage(err, 'No se pudo guardar la plantilla.'))
      })
      .finally(() => setPendingSubmit(false))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:p-8" data-testid="template-editor-overlay">
      <div className="w-full max-w-xl rounded-xl border border-surface-border bg-surface-card p-4" role="dialog" aria-label="Editor de plantilla">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-text-base">
              {editing ? 'Editar plantilla' : 'Nueva plantilla'}
            </p>
            {editing && template && (
              <p className="text-xs text-text-muted">
                {template.status} · {template.category} ({categoryCost(template.category)})
                {template.status === 'APPROVED' && ' · la edición va a revisión (1 cada 24 h)'}
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} className="text-text-muted hover:text-text-base" aria-label="Cerrar editor">
            <X className="size-4" />
          </button>
        </div>

        {editing && template && !isEditable && (
          <p className="mb-3 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800">
            Las plantillas en estatus {template.status} no se pueden editar.
          </p>
        )}

        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {!editing && (
              <label className="flex flex-col gap-1 sm:col-span-1">
                <span className="text-xs font-medium text-text-base">Nombre (slug)</span>
                <input
                  type="text"
                  value={slugifyName(name)}
                  onChange={(e) => setName(slugifyName(e.target.value))}
                  placeholder="seguimiento_cita"
                  className={cn('min-h-[36px] rounded-md border bg-surface-card px-2.5 py-1.5 text-sm', nameValid ? 'border-surface-border' : 'border-red-400')}
                  data-testid="tpl-name"
                />
                {!nameValid && <span className="text-[10px] text-red-600">Solo minúsculas, números y guiones bajos.</span>}
              </label>
            )}
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-text-base">Categoría</span>
              <select
                value={category}
                onChange={(e) => {
                  const v = e.target.value as 'MARKETING' | 'UTILITY'
                  if (editing && template && template.status === 'APPROVED') return
                  setCategory(v)
                }}
                disabled={editing && template?.status === 'APPROVED'}
                className="min-h-[36px] rounded-md border border-surface-border bg-surface-card px-2.5 py-1.5 text-sm"
                data-testid="tpl-category"
              >
                <option value="UTILITY">Utility ({categoryCost('UTILITY')})</option>
                <option value="MARKETING">Marketing ({categoryCost('MARKETING')})</option>
              </select>
            </label>
            {!editing && (
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-text-base">Idioma</span>
                <select value={language} onChange={(e) => setLanguage(e.target.value as 'es' | 'es_MX')} className="min-h-[36px] rounded-md border border-surface-border bg-surface-card px-2.5 py-1.5 text-sm" data-testid="tpl-language">
                  <option value="es">es</option>
                  <option value="es_MX">es_MX</option>
                </select>
              </label>
            )}
          </div>

          <label className="flex flex-col gap-1">
            <span className={cn('text-xs font-medium', bodyInvalid && headerInvalid ? 'text-red-600' : 'text-text-base')}>
              Cuerpo con variables {'{{1}}'}{'{{2}}'} … (consecutivas)
            </span>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              placeholder="Hola {{1}}, su cita es {{2}}."
              className="resize-none rounded-md border border-surface-border bg-surface-card px-2.5 py-1.5 text-sm"
              data-testid="tpl-body"
            />
          </label>

          {placeholders.length > 0 && (
            <div className="flex flex-col gap-1.5 rounded-lg border border-surface-border bg-surface-hover p-2.5">
              <p className="text-xs font-medium text-text-base">Ejemplos por variable</p>
              {placeholders.map((token) => (
                <input
                  key={token}
                  type="text"
                  value={examples[token] ?? ''}
                  onChange={(e) => setExamples((ex) => ({ ...ex, [token]: e.target.value }))}
                  placeholder={`Ejemplo para {{${token}}}`}
                  aria-label={`Ejemplo para {{${token}}}`}
                  className="min-h-[34px] rounded-md border border-surface-border bg-surface-card px-2.5 py-1 text-sm"
                />
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className={cn('text-xs font-medium', headerInvalid ? 'text-red-600' : 'text-text-base')}>Header (opcional, ≤60)</span>
              <input type="text" value={headerText} onChange={(e) => setHeaderText(e.target.value)} className="min-h-[36px] rounded-md border border-surface-border bg-surface-card px-2.5 py-1.5 text-sm" data-testid="tpl-header" />
            </label>
            <label className="flex flex-col gap-1">
              <span className={cn('text-xs font-medium', footerInvalid ? 'text-red-600' : 'text-text-base')}>Footer (opcional, ≤60)</span>
              <input type="text" value={footerText} onChange={(e) => setFooterText(e.target.value)} className="min-h-[36px] rounded-md border border-surface-border bg-surface-card px-2.5 py-1.5 text-sm" data-testid="tpl-footer" />
            </label>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-text-base">Botones (0–3)</span>
              <button
                type="button"
                onClick={() => setButtons((v) => [...v, { type: 'QUICK_REPLY', text: '', url: '', phone_number: '' }])}
                disabled={buttons.length >= 3}
                className="rounded-md border border-surface-border px-2 py-1 text-xs text-text-muted hover:bg-surface-hover disabled:opacity-50"
              >
                + Botón
              </button>
            </div>
            {buttons.map((b, i) => (
              <div key={i} className="flex flex-wrap items-center gap-1.5">
                <select
                  value={b.type}
                  onChange={(e) => setButtons((v) => v.map((o, oI) => (oI === i ? { ...o, type: e.target.value as ButtonDraft['type'] } : o)))}
                  className="min-h-[34px] rounded-md border border-surface-border bg-surface-card px-2 py-1 text-xs"
                >
                  <option value="QUICK_REPLY">Quick reply</option>
                  <option value="URL">URL</option>
                  <option value="PHONE_NUMBER">Teléfono</option>
                </select>
                <input
                  type="text"
                  value={b.text}
                  onChange={(e) => setButtons((v) => v.map((o, oI) => (oI === i ? { ...o, text: e.target.value } : o)))}
                  placeholder="Texto (≤25)"
                  className="min-h-[34px] w-28 rounded-md border border-surface-border bg-surface-card px-2 py-1 text-sm"
                />
                {b.type === 'URL' && (
                  <input
                    type="text"
                    value={b.url}
                    onChange={(e) => setButtons((v) => v.map((o, oI) => (oI === i ? { ...o, url: e.target.value } : o)))}
                    placeholder="https://…"
                    className="min-h-[34px] flex-1 rounded-md border border-surface-border bg-surface-card px-2 py-1 text-sm"
                  />
                )}
                {b.type === 'PHONE_NUMBER' && (
                  <input
                    type="text"
                    value={b.phone_number}
                    onChange={(e) => setButtons((v) => v.map((o, oI) => (oI === i ? { ...o, phone_number: e.target.value } : o)))}
                    placeholder="+525548907004"
                    className="min-h-[34px] flex-1 rounded-md border border-surface-border bg-surface-card px-2 py-1 text-sm"
                  />
                )}
                <button type="button" onClick={() => setButtons((v) => v.filter((_, oI) => oI !== i))} className="rounded-md p-1.5 text-text-muted hover:text-red-600" aria-label="Quitar botón">
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
          </div>

          {preview != null && (
            <div className="rounded-lg border border-surface-border bg-surface-hover p-2.5" data-testid="tpl-preview">
              <p className="mb-1 text-[10px] uppercase tracking-wide text-text-muted">Preview</p>
              {headerText.trim() && <p className="text-sm font-semibold text-text-base">{headerText}</p>}
              <p className="whitespace-pre-wrap text-sm text-text-base">{preview}</p>
              {footerText.trim() && <p className="mt-1 text-[10px] text-text-muted">{footerText}</p>}
              {buttons.length > 0 && (
                <div className="mt-1.5 flex flex-col gap-1">
                  {buttons.map((b, i) => (
                    <span key={i} className="rounded-md border border-surface-border bg-surface-card px-2 py-1 text-center text-xs text-text-muted">
                      {b.type === 'URL' ? '🔗' : b.type === 'PHONE_NUMBER' ? '📞' : '💬'} {b.text || '(sin texto)'}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-surface-border pt-3">
            <p className="text-[10px] text-text-muted">
              Al guardar, Meta revisa la plantilla (minutos–24 h). Crear/editar no cobra; cobran los envíos entregados.
            </p>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="flex items-center gap-2 rounded-lg bg-brand-primary px-3 py-2 text-sm font-medium text-white hover:bg-brand-primary-hover disabled:opacity-50"
              data-testid="tpl-save"
            >
              {pendingSubmit ? <Loader2 className="size-4 animate-spin" /> : <SendHorizonal className="size-4" />}
              {editing ? 'Guardar cambios' : 'Crear plantilla'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
