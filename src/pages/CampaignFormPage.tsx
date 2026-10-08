import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ArrowLeft, Loader2, FileText, Upload, Trash2 } from 'lucide-react'
import {
  createCampaign,
  fetchCampaign,
  updateCampaign,
  buildPlatformUrls,
  type CampaignWarning,
} from '@/lib/api/campaigns'
import {
  fetchCampaignDocuments,
  uploadCampaignDocument,
  deleteCampaignDocument,
  type CampaignDocument,
} from '@/lib/api/campaign-documents'
import { FlowEditor } from '@/components/campaigns/flow/FlowEditor'
import { PlatformBadgeInput } from '@/components/campaigns/PlatformBadgeInput'
import {
  validateEntryMessage,
  validateFlowDefinition,
  type FlowDefinition,
} from '@/components/campaigns/flow/flowValidator'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'

function flowWarningSummary(warnings: CampaignWarning[]): string {
  if (warnings.length === 1) return warnings[0].message
  return `${warnings.length} avisos en el flujo (ej. ramas sin asignación)`
}

function Card({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-surface-border bg-surface-card p-4 md:p-6">
      <h2 className="text-lg font-semibold text-text-base">{title}</h2>
      {description && <p className="mt-1 text-sm text-text-muted">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

export function CampaignFormPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const isEdit = !!id
  const queryClient = useQueryClient()
  const [searchParams] = useSearchParams()
  const [isBase, setIsBase] = useState(searchParams.get('kind') === 'base')

  const [name, setName] = useState('')
  const [entryMessage, setEntryMessage] = useState('')
  const [flow, setFlow] = useState<FlowDefinition>({ nodes: {} })
  const [platforms, setPlatforms] = useState<string[]>([])
  // Inicializar el formulario solo una vez por campaña (un refetch no pisa el estado local).
  const initializedFor = useRef<string | null>(null)

  // Documentos de la campaña
  const [docDisplayName, setDocDisplayName] = useState('')
  const [docFile, setDocFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const campaignQuery = useQuery({
    queryKey: ['campaign', id],
    queryFn: () => fetchCampaign(id!),
    enabled: isEdit,
  })

  useEffect(() => {
    if (!isEdit || !campaignQuery.data) return
    setIsBase(campaignQuery.data.kind === 'base')
    if (initializedFor.current === id) return
    initializedFor.current = id ?? null
    setName(campaignQuery.data.name)
    setEntryMessage(campaignQuery.data.entryMessage)
    setFlow((campaignQuery.data.flowDefinition ?? { nodes: {} }) as unknown as FlowDefinition)
    setPlatforms(campaignQuery.data.origins ?? [])
  }, [isEdit, campaignQuery.data, id])

  const createMutation = useMutation({
    mutationFn: createCampaign,
    onSuccess: (campaign) => {
      toast.success('Campaña creada')
      if (campaign.warnings && campaign.warnings.length > 0) {
        toast.warning(flowWarningSummary(campaign.warnings))
      }
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] })
      navigate(`/campaigns/${campaign.id}/edit`)
    },
    onError: () => toast.error('No se pudo crear la campaña'),
  })

  const updateMutation = useMutation({
    mutationFn: (args: { id: string; payload: Parameters<typeof updateCampaign>[1] }) =>
      updateCampaign(args.id, args.payload),
    onSuccess: (campaign) => {
      toast.success('Campaña actualizada')
      if (campaign.warnings && campaign.warnings.length > 0) {
        toast.warning(flowWarningSummary(campaign.warnings))
      }
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] })
      void queryClient.invalidateQueries({ queryKey: ['campaign', id] })
    },
    onError: () => toast.error('No se pudo actualizar la campaña'),
  })

  const entryIssues = validateEntryMessage(entryMessage)

  // Documentos de la campaña
  const documentsQuery = useQuery({
    queryKey: ['campaign-documents', id],
    queryFn: () => fetchCampaignDocuments(id!),
    enabled: isEdit && !!id,
  })

  const uploadDocMutation = useMutation({
    mutationFn: ({ file, displayName }: { file: File; displayName: string }) =>
      uploadCampaignDocument(id!, file, displayName),
    onSuccess: () => {
      toast.success('Documento subido')
      void queryClient.invalidateQueries({ queryKey: ['campaign-documents', id] })
      setDocDisplayName('')
      setDocFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'No se pudo subir el documento'
      toast.error(msg)
    },
  })

  const deleteDocMutation = useMutation({
    mutationFn: (docId: string) => deleteCampaignDocument(id!, docId),
    onSuccess: () => {
      toast.success('Documento eliminado')
      void queryClient.invalidateQueries({ queryKey: ['campaign-documents', id] })
    },
    onError: () => toast.error('No se pudo eliminar el documento'),
  })

  function handleUploadDoc() {
    if (!docFile || !docDisplayName.trim()) {
      toast.error('Selecciona un archivo y dale un nombre descriptivo')
      return
    }
    uploadDocMutation.mutate({ file: docFile, displayName: docDisplayName.trim() })
  }

  function handleDeleteDoc(docId: string) {
    if (!confirm('¿Eliminar este documento? Ya no estará disponible para enviar, pero los mensajes históricos se conservan.')) return
    deleteDocMutation.mutate(docId)
  }

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const publicBaseUrl = window.location.origin
  const campaignSlug = campaignQuery.data?.slug
  const platformUrls = useMemo(
    () => (campaignSlug ? buildPlatformUrls(publicBaseUrl, campaignSlug, platforms) : []),
    [campaignSlug, platforms],
  )

  function onSave() {
    if (!isBase && entryIssues.length > 0) {
      toast.error(entryIssues[0].message)
      return
    }
    if (isEdit && id) {
      const flowIssues = validateFlowDefinition(flow).filter((i) => (i.severity ?? 'error') === 'error')
      if (flowIssues.length > 0) {
        toast.error(flowIssues[0].message)
        return
      }
      updateMutation.mutate({
        id,
        payload: isBase
          ? { name, flowDefinition: flow as unknown as Record<string, unknown> }
          : { name, entryMessage, flowDefinition: flow as unknown as Record<string, unknown>, origins: platforms },
      })
    } else {
      createMutation.mutate(
        isBase
          ? { name, kind: 'base', flowDefinition: flow as unknown as Record<string, unknown> }
          : { name, entryMessage, origins: platforms },
      )
    }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending
  const isLoadingEdit = isEdit && campaignQuery.isLoading

  if (isLoadingEdit) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" type="button" onClick={() => navigate('/campaigns')} className="gap-1.5">
          <ArrowLeft className="size-4" /> <span className="hidden sm:inline">Volver</span>
        </Button>
        <h1 className="text-xl sm:text-2xl font-semibold text-text-base">{isEdit ? 'Editar campaña' : isBase ? 'Nueva campaña base' : 'Nueva campaña'}</h1>
      </div>

      {isBase && (
        <p className="text-sm text-text-muted">
          Esta campaña atrapa a los leads que llegan sin folio. No necesita mensaje de
          entrada ni orígenes: arranca directo con el flujo de conversación.
        </p>
      )}

      <Card title="General" description="Nombre interno de la campaña. El slug público se genera automáticamente.">
        <div className="space-y-2">
          <Label htmlFor="campaign-name">Nombre</Label>
          <Input id="campaign-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Campaña Verano" />
        </div>
      </Card>

      {!isBase && (
        <Card title="Mensaje de entrada" description="El mensaje que el lead enviará a WhatsApp. Debe incluir {{folio}} para que el sistema lo inscriba.">
          <div className="space-y-2">
            <Label htmlFor="campaign-entry">Mensaje del lead</Label>
            <Textarea
              id="campaign-entry"
              value={entryMessage}
              onChange={(e) => setEntryMessage(e.target.value)}
              rows={3}
              placeholder="Hola 👋 Mi folio es {{folio}}. Quiero más información."
              className="resize-none"
            />
            <p className="text-xs text-text-muted">
              Incluye <code>{'{{folio}}'}</code> — el lead enviará este mensaje con su folio y arrancará el flujo.
            </p>
            {entryIssues.length > 0 && <p className="text-xs text-destructive">{entryIssues[0].message}</p>}
          </div>
        </Card>
      )}

      {!isBase && (
        <Card
          title="Orígenes / Plataformas"
          description="Las plataformas donde estará presente la campaña. Cada una genera su propia URL de captura con el parámetro origin."
        >
          <div className="space-y-2">
            <Label htmlFor="platform-origin-input">Plataformas</Label>
            <PlatformBadgeInput value={platforms} onChange={setPlatforms} inputId="platform-origin-input" />
            {platforms.length === 0 && (
              <p className="text-xs text-text-muted">
                Sin plataformas, la URL de captura no incluye el parámetro origin (los leads quedarán como origen desconocido).
              </p>
            )}
          </div>
        </Card>
      )}

      {!isBase && isEdit && campaignSlug && (
        <Card title="URLs de captura" description="Una URL por plataforma. Pégala en la plataforma correspondiente.">
          <ul className="space-y-2">
            {platformUrls.length === 0 ? (
              <li className="text-sm text-text-muted">
                Sin plataformas, la URL base es:{' '}
                <code className="text-xs">{`${publicBaseUrl}/go/${campaignSlug}`}</code>
              </li>
            ) : (
              platformUrls.map(({ platform, url }) => (
                <li key={platform} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-text-base">{platform}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => navigator.clipboard?.writeText(url)}
                    >
                      Copiar
                    </Button>
                  </div>
                  <code className="block w-full break-all rounded-md border border-surface-border bg-surface-muted/20 px-2 py-1 text-xs text-text-base">
                    {url}
                  </code>
                </li>
              ))
            )}
          </ul>
        </Card>
      )}

      {isEdit && (
        <Card title="Documentos de la campaña" description="Archivos que los ejecutivos pueden enviar a los leads desde el chat. Solo imágenes (JPG, PNG, WEBP) y PDF.">
          {/* Upload form */}
          <div className="mb-4 space-y-2 rounded-lg border border-surface-border p-3">
            <Label htmlFor="doc-display-name">Nombre descriptivo</Label>
            <Input
              id="doc-display-name"
              value={docDisplayName}
              onChange={(e) => setDocDisplayName(e.target.value)}
              placeholder="Ej: Catálogo de casas Premium"
            />
            <Label htmlFor="doc-file">Archivo</Label>
            <input
              ref={fileInputRef}
              id="doc-file"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-text-muted file:mr-3 file:rounded-md file:border-0 file:bg-brand-primary file:px-4 file:py-2 file:text-white hover:file:bg-brand-primary-hover"
            />
            <Button
              type="button"
              size="sm"
              onClick={handleUploadDoc}
              disabled={!docFile || !docDisplayName.trim() || uploadDocMutation.isPending}
              className="gap-1.5"
            >
              {uploadDocMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Upload className="size-4" />
              )}
              Subir documento
            </Button>
          </div>

          {/* Documents list */}
          {documentsQuery.isLoading && (
            <p className="text-sm text-text-muted">Cargando documentos…</p>
          )}
          {!documentsQuery.isLoading && (documentsQuery.data?.length ?? 0) === 0 && (
            <p className="text-sm text-text-muted">No hay documentos. Sube el primero arriba.</p>
          )}
          {documentsQuery.data && documentsQuery.data.length > 0 && (
            <ul className="space-y-2">
              {documentsQuery.data.map((doc: CampaignDocument) => (
                <li
                  key={doc.id}
                  className="flex items-center gap-3 rounded-lg border border-surface-border p-2"
                >
                  {doc.mimeType.startsWith('image/') ? (
                    <img
                      src={doc.cloudinaryUrl}
                      alt={doc.displayName}
                      className="size-10 rounded object-cover"
                    />
                  ) : (
                    <div className="flex size-10 items-center justify-center rounded bg-surface-hover">
                      <FileText className="size-5 text-text-muted" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-text-base">{doc.displayName}</p>
                    <p className="truncate text-xs text-text-muted">
                      {doc.fileName} · {formatFileSize(doc.fileSize)} · {doc.mimeType}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteDoc(doc.id)}
                    disabled={deleteDocMutation.isPending}
                    className="text-text-muted hover:text-destructive"
                    aria-label="Eliminar documento"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {!isEdit && (
        <p className="text-sm text-text-muted">
          Tras crear la campaña, podrás subir documentos y configurar el flujo de conversación.
        </p>
      )}

      {(isEdit || isBase) && (
        <Card title="Conversación automática" description="Define las preguntas y respuestas que verá el lead. Los cambios se guardan con «Guardar cambios».">
          <FlowEditor value={flow} onChange={setFlow} />
        </Card>
      )}

      <div className="flex items-center justify-end gap-3">
        <Button variant="outline" type="button" onClick={() => navigate('/campaigns')} disabled={isSaving}>
          Cancelar
        </Button>
        <Button type="button" onClick={onSave} disabled={isSaving} className="gap-1.5">
          {isSaving && <Loader2 className="size-4 animate-spin" />}
          {isEdit ? 'Guardar cambios' : 'Crear campaña'}
        </Button>
      </div>
    </div>
  )
}