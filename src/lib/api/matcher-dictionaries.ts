import { api } from '@/lib/axios'
import type { MatcherDictionary } from '@/lib/matcher/types'

export type { MatcherDictionary } from '@/lib/matcher/types'

export type CreateDictionaryPayload = {
  slug: string
  name: string
  categories: MatcherDictionary['categories']
}
export type UpdateDictionaryPayload = Partial<Pick<MatcherDictionary, 'slug' | 'name' | 'categories'>>

export async function fetchDictionaries(): Promise<MatcherDictionary[]> {
  const { data } = await api.get<{ dictionaries: MatcherDictionary[] }>('/v1/matcher-dictionaries')
  return data.dictionaries
}

export async function fetchDictionary(id: string): Promise<MatcherDictionary> {
  const { data } = await api.get<MatcherDictionary>(`/v1/matcher-dictionaries/${id}`)
  return data
}

export async function createDictionary(payload: CreateDictionaryPayload): Promise<MatcherDictionary> {
  const { data } = await api.post<MatcherDictionary>('/v1/matcher-dictionaries', payload)
  return data
}

export async function updateDictionary(
  id: string,
  payload: UpdateDictionaryPayload
): Promise<MatcherDictionary> {
  const { data } = await api.patch<MatcherDictionary>(`/v1/matcher-dictionaries/${id}`, payload)
  return data
}

export async function cloneDictionary(id: string): Promise<MatcherDictionary> {
  const { data } = await api.post<MatcherDictionary>(`/v1/matcher-dictionaries/${id}/clone`)
  return data
}

export async function deleteDictionary(id: string): Promise<void> {
  await api.delete(`/v1/matcher-dictionaries/${id}`)
}