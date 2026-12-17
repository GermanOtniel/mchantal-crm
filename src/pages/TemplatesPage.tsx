import { useState } from 'react'
import { Loader2, Plus, RefreshCw, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api/auth'
import { useTemplatesAll, useSyncTemplates, useDeleteTemplate } from '@/hooks/useTemplates'
import { TemplateEditorDialog } from '@/components/templates/TemplateEditorDialog'
import { cn } from '@/lib/utils'
import type { TemplateItem } from '@/lib/api/whatsapp'

const EDITABLE_STATUSES = new Set(['APPROVED', 'REJECTED', 'PAUSED'])

const STATUS_STYLE: Record<string, string> = {
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  REJECTED: 'bg-red-50 text-red-700 border-red-200',
  PAUSED: 'bg-orange-50 text-orange-700 border-orange-200',
  DISABLED: 'bg-gray-100 text-gray-600 border-gray-200',
  PENDING_DELETION: 'bg-amber-50 text-amber-800 border-amber-200',
  DEFAULT: 'bg-surface-hover text-text-muted border-surface-border',
}

function statusChip(status: string) {
  return cn('rounded-full border px-2 py-0.5 text-[10px] font-medium leading-4', STATUS_STYLE[status] ?? STATUS_STYLE.DEFAULT)
}

function costLabel(category: string): string {
  return category === 'MARKETING' ? '$0.73' : '$0.16'
}

/**
 * Página de gestión de plantillas de WhatsApp (Fase 2). Gated
 * `whatsapp_templates.manage`: tabla con estatus, sync, crear/editar/borrar.
 */
export function TemplatesPage() {
  const { data: templates, isLoading } = useTemplatesAll()
  const syncTemplates = useSyncTemplates()
  const deleteTemplate = useDeleteTemplate()
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<TemplateItem | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<TemplateItem | null>(null)

  function handleDelete() {
    if (!confirmDelete) return
    deleteTemplate.mutate(confirmDelete.id, {
      onSuccess: () => {
        toast.success('Plantilla borrada. (Si era APPROVED, el nombre queda bloqueado 30 días en Meta.)')
        setConfirmDelete(null)
      },
      onError: (err) => {
        toast.error(getApiErrorMessage(err, 'No se pudo borrar la plantilla.'))
        setConfirmDelete(null)
      },
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold text-text-base">Plantillas de WhatsApp</h1>
          <p className="text-xs text-text-muted">
            Crear, editar y borrar las plantillas de re-engagement. Meta las revisa al guardar (minutos–24 h).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => syncTemplates.mutate(undefined, {
              onSuccess: (r) => toast.success(`Sincronizadas: ${r.synced}`),
              onError: (e) => toast.error(getApiErrorMessage(e, 'No se pudo sincronizar con Meta.')),
            })}
            disabled={syncTemplates.isPending}
            className="flex items-center gap-1.5 rounded-lg border border-surface-border bg-surface-card px-3 py-2 text-xs font-medium text-text-muted hover:bg-surface-hover disabled:opacity-50"
          >
            {syncTemplates.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
            Sincronizar
          </button>
          <button
            type="button"
            onClick={() => { setEditing(null); setEditorOpen(true) }}
            className="flex items-center gap-1.5 rounded-lg bg-brand-primary px-3 py-2 text-xs font-medium text-white hover:bg-brand-primary-hover"
          >
            <Plus className="size-3.5" />
            Nueva plantilla
          </button>
        </div>
      </div>

      {isLoading && (
        <p className="flex items-center gap-2 text-sm text-text-muted">
          <Loader2 className="size-4 animate-spin" /> Cargando plantillas…
        </p>
      )}

      {!isLoading && (templates ?? []).length === 0 && (
        <div className="rounded-lg border border-surface-border bg-surface-card p-6 text-center text-sm text-text-muted">
          No hay plantillas sincronizadas. Crea la primera o sincroniza con Meta.
        </div>
      )}

      {(templates ?? []).length > 0 && (
        <div className="overflow-hidden rounded-xl border border-surface-border bg-surface-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-surface-border bg-surface-hover text-[10px] uppercase tracking-wide text-text-muted">
              <tr>
                <th className="px-3 py-2">Nombre</th>
                <th className="px-3 py-2">Categoría</th>
                <th className="px-3 py-2">Idioma</th>
                <th className="px-3 py-2">Estatus</th>
                <th className="px-3 py-2">Calidad</th>
                <th className="px-3 py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {(templates ?? []).map((t) => (
                <tr key={t.id} className="border-b border-surface-border last:border-0">
                  <td className="px-3 py-2">
                    <p className="font-medium text-text-base">{t.name}</p>
                    <p className="text-[10px] text-text-muted">
                      {t.variablesCount > 0 ? `${t.variablesCount} variable(s)` : 'sin variables'}
                      {!t.sendSupported && ' · no soportada por el picker'}
                    </p>
                  </td>
                  <td className="px-3 py-2 text-xs text-text-muted">
                    {t.category}
                    <span className="block text-[10px]">{costLabel(t.category)}</span>
                  </td>
                  <td className="px-3 py-2 text-xs text-text-muted">{t.language}</td>
                  <td className="px-3 py-2">
                    <span className={statusChip(t.status)}>{t.status}</span>
                  </td>
                  <td className="px-3 py-2 text-xs text-text-muted">{t.qualityScore ?? '—'}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => { setEditing(t); setEditorOpen(true) }}
                        disabled={!EDITABLE_STATUSES.has(t.status)}
                        className="rounded-md p-1.5 text-text-muted hover:bg-surface-hover hover:text-text-base disabled:opacity-30"
                        aria-label={`Editar ${t.name}`}
                        title={EDITABLE_STATUSES.has(t.status) ? 'Editar' : `No editable en ${t.status}`}
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(t)}
                        disabled={t.status === 'DISABLED'}
                        className="rounded-md p-1.5 text-text-muted hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                        aria-label={`Borrar ${t.name}`}
                        title="Borrar"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editorOpen && (
        <TemplateEditorDialog
          open
          onClose={() => setEditorOpen(false)}
          template={editing}
        />
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" data-testid="tpl-delete-confirm">
          <div className="w-full max-w-sm rounded-xl border border-surface-border bg-surface-card p-4" role="dialog" aria-label="Confirmar borrado">
            <p className="text-sm font-semibold text-text-base">¿Borrar "{confirmDelete.name}"?</p>
            <p className="mt-1 text-xs text-text-muted">
              Se elimina en Meta y en el CRM. Si está APPROVED, el nombre queda bloqueado 30 días.
            </p>
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDelete(null)} className="rounded-lg border border-surface-border px-3 py-1.5 text-xs text-text-muted hover:bg-surface-hover">
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleteTemplate.isPending}
                className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleteTemplate.isPending && <Loader2 className="size-3.5 animate-spin" />}
                Borrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
