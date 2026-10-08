import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CampaignAnalyticsPanel } from '@/components/analytics/CampaignAnalyticsPanel'

export function CampaignAnalyticsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  if (!id) {
    return (
      <div className="mx-auto max-w-5xl p-4 md:p-6">
        <p className="text-sm text-text-muted">Campaña no especificada.</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          type="button"
          onClick={() => navigate('/analytics')}
          className="gap-1.5"
        >
          <ArrowLeft className="size-4" /> <span className="hidden sm:inline">Volver al dashboard</span>
        </Button>
        <h1 className="text-xl sm:text-2xl font-semibold text-text-base">Analytics de campaña</h1>
      </div>
      <CampaignAnalyticsPanel campaignId={id} />
    </div>
  )
}