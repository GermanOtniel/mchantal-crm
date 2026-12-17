import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  listTemplates,
  syncTemplates,
  type SyncTemplatesResult,
  type TemplateItem,
} from '@/lib/api/whatsapp'

/** Snapshot local de plantillas aprobadas (picker). staleTime corto: el estado de Meta cambia. */
export function useTemplates() {
  return useQuery<TemplateItem[]>({
    queryKey: ['whatsapp', 'templates'],
    queryFn: listTemplates,
    staleTime: 60_000,
  })
}

/** Sync manual con Meta (gated whatsapp_templates.manage; si falla 403 el botón no aparece). */
export function useSyncTemplates() {
  const queryClient = useQueryClient()
  return useMutation<SyncTemplatesResult>({
    mutationFn: syncTemplates,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['whatsapp', 'templates'] })
    },
  })
}
