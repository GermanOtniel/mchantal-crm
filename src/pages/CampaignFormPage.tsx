import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ArrowLeft, Loader2 } from 'lucide-react'
import {
  createCampaign,
  fetchCampaign,
  updateCampaign,
} from '@/lib/api/campaigns'
import { FlowEditor } from '@/components/campaigns/flow/FlowEditor'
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

  const [name, setName] = useState('')
  const [entryMessage, setEntryMessage] = useState('')
  const [flow, setFlow] = useState<FlowDefinition>({ nodes: {} })
  // Inicializar el formulario solo una vez por campaña (un refetch no pisa el estado local).
  const initializedFor = useRef<string | null>(null)

  const campaignQuery = useQuery({
    queryKey: ['campaign', id],
    queryFn: () => fetchCampaign(id!),
    enabled: isEdit,
  })

  useEffect(() => {
    if (!isEdit || !campaignQuery.data) return
    if (initializedFor.current === id) return
    initializedFor.current = id ?? null
    setName(campaignQuery.data.name)
    setEntryMessage(campaignQuery.data.entryMessage)
    setFlow((campaignQuery.data.flowDefinition ?? { nodes: {} }) as unknown as FlowDefinition)
  }, [isEdit, campaignQuery.data, id])

  const createMutation = useMutation({
    mutationFn: createCampaign,
    onSuccess: (campaign) => {
      toast.success('Campaña creada')
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] })
      navigate(`/campaigns/${campaign.id}/edit`)
    },
    onError: () => toast.error('No se pudo crear la campaña'),
  })

  const updateMutation = useMutation({
    mutationFn: (args: { id: string; payload: Parameters<typeof updateCampaign>[1] }) =>
      updateCampaign(args.id, args.payload),
    onSuccess: () => {
      toast.success('Campaña actualizada')
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] })
      void queryClient.invalidateQueries({ queryKey: ['campaign', id] })
    },
    onError: () => toast.error('No se pudo actualizar la campaña'),
  })

  const entryIssues = validateEntryMessage(entryMessage)

  function onSave() {
    if (entryIssues.length > 0) {
      toast.error(entryIssues[0].message)
      return
    }
    if (isEdit && id) {
      const flowIssues = validateFlowDefinition(flow)
      if (flowIssues.length > 0) {
        toast.error(flowIssues[0].message)
        return
      }
      updateMutation.mutate({
        id,
        payload: {
          name,
          entryMessage,
          flowDefinition: flow as unknown as Record<string, unknown>,
        },
      })
    } else {
      createMutation.mutate({ name, entryMessage })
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
        <h1 className="text-2xl font-semibold text-text-base">{isEdit ? 'Editar campaña' : 'Nueva campaña'}</h1>
      </div>

      <Card title="General" description="Nombre interno de la campaña. El slug público se genera automáticamente.">
        <div className="space-y-2">
          <Label htmlFor="campaign-name">Nombre</Label>
          <Input id="campaign-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Campaña Verano" />
        </div>
      </Card>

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

      {isEdit && (
        <Card title="Conversación automática" description="Define las preguntas y respuestas que verá el lead. Los cambios se guardan con «Guardar cambios».">
          <FlowEditor value={flow} onChange={setFlow} />
        </Card>
      )}

      {!isEdit && (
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