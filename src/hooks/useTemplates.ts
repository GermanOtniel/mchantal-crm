import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createTemplate,
  deleteTemplate,
  editTemplate,
  listAllTemplates,
  listTemplates,
  syncTemplates,
  type CreateTemplatePayload,
  type EditTemplatePayload,
  type SyncTemplatesResult,
  type TemplateItem,
  type TemplateManageResult,
} from '@/lib/api/whatsapp'

/** Snapshot local de plantillas aprobadas (picker del operador). */
export function useTemplates() {
  return useQuery<TemplateItem[]>({
    queryKey: ['whatsapp', 'templates'],
    queryFn: listTemplates,
    staleTime: 60_000,
  })
}

/** Vista de gestión: TODAS las plantillas sin filtrar por estatus. */
export function useTemplatesAll() {
  return useQuery<TemplateItem[]>({
    queryKey: ['whatsapp', 'templates', 'all'],
    queryFn: listAllTemplates,
    staleTime: 0,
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

export function useCreateTemplate() {
  const queryClient = useQueryClient()
  return useMutation<TemplateManageResult, Error, CreateTemplatePayload>({
    mutationFn: createTemplate,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['whatsapp', 'templates'] })
    },
  })
}

export function useEditTemplate() {
  const queryClient = useQueryClient()
  return useMutation<TemplateManageResult, Error, { id: string; payload: EditTemplatePayload }>({
    mutationFn: ({ id, payload }) => editTemplate(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['whatsapp', 'templates'] })
    },
  })
}

export function useDeleteTemplate() {
  const queryClient = useQueryClient()
  return useMutation<{ deleted: boolean }, Error, string>({
    mutationFn: (id) => deleteTemplate(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['whatsapp', 'templates'] })
    },
  })
}
