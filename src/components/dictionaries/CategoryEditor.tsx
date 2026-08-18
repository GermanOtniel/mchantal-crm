import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AliasInput } from './AliasInput'
import type { MatcherCategory } from '@/lib/matcher/types'

type Props = {
  categories: MatcherCategory[]
  onChange: (categories: MatcherCategory[]) => void
  /** Códigos de issue por índice de categoría, para feedback inline. */
  issueCodesByIndex?: Record<number, string[]>
}

export function CategoryEditor({ categories, onChange, issueCodesByIndex = {} }: Props) {
  function update(index: number, patch: Partial<MatcherCategory>) {
    onChange(categories.map((c, i) => (i === index ? { ...c, ...patch } : c)))
  }

  function remove(index: number) {
    onChange(categories.filter((_, i) => i !== index))
  }

  function add() {
    onChange([...categories, { id: '', label: '', aliases: [] }])
  }

  return (
    <div className="space-y-3">
      {categories.map((cat, i) => {
        const issues = issueCodesByIndex[i] ?? []
        return (
          <div key={i} className="rounded-lg border border-surface-border bg-surface-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wide text-text-muted">
                Categoría {i + 1}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                type="button"
                aria-label="Eliminar categoría"
                className="text-text-muted hover:text-destructive"
                onClick={() => remove(i)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor={`cat-id-${i}`}>ID</Label>
                <Input
                  id={`cat-id-${i}`}
                  value={cat.id}
                  onChange={(e) => update(i, { id: e.target.value })}
                  placeholder="jalisco"
                  aria-invalid={issues.includes('CATEGORY_ID_EMPTY') || issues.includes('CATEGORY_ID_DUPLICATE')}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`cat-label-${i}`}>Etiqueta</Label>
                <Input
                  id={`cat-label-${i}`}
                  value={cat.label}
                  onChange={(e) => update(i, { label: e.target.value })}
                  placeholder="Jalisco"
                  aria-invalid={issues.includes('CATEGORY_LABEL_EMPTY')}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Aliases</Label>
              <AliasInput
                aliases={cat.aliases}
                onChange={(aliases) => update(i, { aliases })}
                aria-invalid={issues.includes('CATEGORY_ALIASES_EMPTY')}
              />
              {issues.includes('CATEGORY_ALIAS_DUPLICATE') && (
                <p className="text-xs text-destructive">Hay alias duplicados (al normalizar).</p>
              )}
              {issues.includes('CATEGORY_ALIASES_EMPTY') && (
                <p className="text-xs text-destructive">Agrega al menos un alias.</p>
              )}
            </div>
          </div>
        )
      })}
      <Button variant="outline" size="sm" type="button" onClick={add} className="gap-1.5">
        <Plus className="size-3.5" /> Agregar categoría
      </Button>
    </div>
  )
}