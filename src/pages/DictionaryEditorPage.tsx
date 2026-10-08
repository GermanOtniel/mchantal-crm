import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Loader2, Save, Download, Upload, Copy } from 'lucide-react'
import { toast } from 'sonner'
import {
  createDictionary,
  fetchDictionary,
  updateDictionary,
  cloneDictionary,
} from '@/lib/api/matcher-dictionaries'
import { validateMatcherDictionary } from '@/lib/matcher/dictionary-validator'
import type { MatcherCategory } from '@/lib/matcher/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { CategoryEditor } from '@/components/dictionaries/CategoryEditor'
import { LiveTester } from '@/components/dictionaries/LiveTester'

function emptyCategories(): MatcherCategory[] {
  return [{ id: '', label: '', aliases: [] }]
}

export function DictionaryEditorPage() {
  const { id } = useParams<{ id?: string }>()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: dict, isLoading } = useQuery({
    queryKey: ['dictionary', id],
    queryFn: () => fetchDictionary(id!),
    enabled: isEdit,
  })

  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [categories, setCategories] = useState<MatcherCategory[]>(emptyCategories())
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (isEdit && dict && !loaded) {
      setName(dict.name)
      setSlug(dict.slug)
      setCategories(dict.categories.length ? dict.categories : emptyCategories())
      setLoaded(true)
    }
  }, [isEdit, dict, loaded])

  const isSystem = dict?.isSystem ?? false
  const readOnly = isSystem

  const issues = useMemo(() => validateMatcherDictionary({ slug, name, categories }), [slug, name, categories])
  const issueByField = useMemo(() => {
    const map: Record<string, string[]> = {}
    for (const iss of issues) {
      const m = iss.field.match(/^categories\[(\d+)\]/)
      if (m) {
        const idx = Number(m[1])
        ;(map[idx] ??= []).push(iss.code)
      }
    }
    return map
  }, [issues])
  const topIssues = issues.filter((i) => !i.field.startsWith('categories['))

  const createMut = useMutation({
    mutationFn: () => createDictionary({ slug, name, categories }),
    onSuccess: (created) => {
      toast.success('Diccionario creado')
      queryClient.invalidateQueries({ queryKey: ['dictionaries'] })
      navigate(`/dictionaries/${created.id}/edit`)
    },
    onError: () => toast.error('No se pudo crear el diccionario'),
  })

  const updateMut = useMutation({
    mutationFn: () => updateDictionary(id!, { slug, name, categories }),
    onSuccess: () => {
      toast.success('Diccionario actualizado')
      queryClient.invalidateQueries({ queryKey: ['dictionaries'] })
      queryClient.invalidateQueries({ queryKey: ['dictionary', id] })
    },
    onError: () => toast.error('No se pudo actualizar el diccionario'),
  })

  const cloneMut = useMutation({
    mutationFn: () => cloneDictionary(id!),
    onSuccess: (clone) => {
      toast.success('Diccionario clonado')
      queryClient.invalidateQueries({ queryKey: ['dictionaries'] })
      navigate(`/dictionaries/${clone.id}/edit`)
    },
    onError: () => toast.error('No se pudo clonar el diccionario'),
  })

  const fileInputRef = useRef<HTMLInputElement>(null)

  function exportJson() {
    const blob = new Blob([JSON.stringify({ slug, name, categories }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${slug || 'diccionario'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  function importJson(file: File) {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as { name?: string; slug?: string; categories?: MatcherCategory[] }
        if (parsed.categories) setCategories(parsed.categories)
        if (parsed.name) setName(parsed.name)
        if (parsed.slug) setSlug(parsed.slug)
        toast.success('Diccionario importado')
      } catch {
 toast.error('Archivo JSON inválido') }
    }
    reader.readAsText(file)
  }

  function handleSave() {
    if (issues.length > 0) {
      toast.error(issues[0].message)
      return
    }
    if (isEdit) updateMut.mutate()
    else createMut.mutate()
  }

  if (isEdit && isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-text-muted">
        <Loader2 className="size-4 animate-spin" /> Cargando diccionario…
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon-sm" type="button" onClick={() => navigate('/dictionaries')} aria-label="Volver">
          <ArrowLeft className="size-4" />
        </Button>
        <h1 className="text-xl sm:text-2xl font-semibold text-text-base flex-1">
          {isEdit ? name || 'Diccionario' : 'Nuevo diccionario'}
        </h1>
        {isSystem && <Badge className="bg-brand-secondary text-brand-secondary-text">Sistema</Badge>}
      </div>

      <section className="rounded-lg border border-surface-border bg-surface-card p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Nombre</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} disabled={readOnly} placeholder="Estados de México" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="slug">Slug</Label>
            <Input id="slug" value={slug} onChange={(e) => setSlug(e.target.value)} disabled={readOnly} placeholder="estados-de-mexico" />
          </div>
        </div>
        {topIssues.length > 0 && (
          <ul className="space-y-1 text-xs text-destructive">
            {topIssues.map((iss, i) => <li key={i}>{iss.message}</li>)}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text-base">Categorías</h2>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" type="button" onClick={exportJson} className="gap-1.5">
              <Download className="size-3.5" /> Exportar
            </Button>
            <Button variant="outline" size="sm" type="button" onClick={() => fileInputRef.current?.click()} className="gap-1.5">
              <Upload className="size-3.5" /> Importar
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) importJson(f); e.target.value = '' }}
            />
          </div>
        </div>
        <CategoryEditor categories={categories} onChange={setCategories} issueCodesByIndex={issueByField} />
      </section>

      <LiveTester categories={categories} />

      {!readOnly && (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" type="button" onClick={() => navigate('/dictionaries')}>Cancelar</Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={createMut.isPending || updateMut.isPending}
            className="gap-1.5"
          >
            <Save className="size-4" /> {isEdit ? 'Guardar' : 'Crear'}
          </Button>
        </div>
      )}
      {readOnly && (
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm text-text-muted">
            Los diccionarios de sistema no se pueden editar. Clónalo para crear una versión editable.
          </p>
          <Button variant="outline" type="button" onClick={() => cloneMut.mutate()} disabled={cloneMut.isPending} className="gap-1.5">
            <Copy className="size-4" /> Clonar
          </Button>
        </div>
      )}
    </div>
  )
}