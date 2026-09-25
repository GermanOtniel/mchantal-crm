import { api } from '@/lib/axios'

export type CampaignDocument = {
  id: string
  campaignId: string
  displayName: string
  fileName: string
  mimeType: string
  fileSize: number
  cloudinaryUrl: string
  createdAt: string
  updatedAt: string
}

export async function fetchCampaignDocuments(
  campaignId: string,
): Promise<CampaignDocument[]> {
  const { data } = await api.get<{ documents: CampaignDocument[] }>(
    `/v1/campaigns/${campaignId}/documents`,
  )
  return data.documents
}

export async function uploadCampaignDocument(
  campaignId: string,
  file: File,
  displayName: string,
): Promise<CampaignDocument> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('displayName', displayName)
  const { data } = await api.post<CampaignDocument>(
    `/v1/campaigns/${campaignId}/documents`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  )
  return data
}

export async function deleteCampaignDocument(
  campaignId: string,
  docId: string,
): Promise<void> {
  await api.delete(`/v1/campaigns/${campaignId}/documents/${docId}`)
}