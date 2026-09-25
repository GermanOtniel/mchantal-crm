import { useQuery } from '@tanstack/react-query'
import { fetchCampaignDocuments } from '@/lib/api/campaign-documents'

export function useCampaignDocuments(campaignId: string | undefined) {
  return useQuery({
    queryKey: ['campaign-documents', campaignId],
    queryFn: () => fetchCampaignDocuments(campaignId!),
    enabled: !!campaignId,
  })
}