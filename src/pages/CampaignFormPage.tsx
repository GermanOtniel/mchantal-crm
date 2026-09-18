import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ArrowLeft, Loader2 } from 'lucide-react'
import {
  createCampaign,
  fetchCampaign,
  updateCampaign,
  buildPlatformUrls,
  type CampaignWarning,
} from '@/lib/api/campaigns'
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
          <ArrowLeft className="size-4" /> Volver
        </Button>
        <h1 className="text-2xl font-semibold text-text-base">{isEdit ? 'Editar campaña' : isBase ? 'Nueva campaña base' : 'Nueva campaña'}</h1>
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

      {(isEdit || isBase) && (
        <Card title="Conversación automática" description="Define las preguntas y respuestas que verá el lead. Los cambios se guardan con «Guardar cambios».">
          <FlowEditor value={flow} onChange={setFlow} />
        </Card>
      )}

      {!isEdit && !isBase && (
        <p className="text-sm text-text-muted">
          Tras crear la campaña, podrás configurar el flujo de conversación.
        </p>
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