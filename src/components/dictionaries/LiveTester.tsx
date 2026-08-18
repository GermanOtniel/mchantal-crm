import { useState, useMemo } from 'react'
import { Sparkles, Check, X } from 'lucide-react'
import { classify } from '@/lib/matcher/classifier'
import type { MatcherCategory } from '@/lib/matcher/types'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Props = {
  categories: MatcherCategory[]
}

/** Probador en vivo: escribe una frase y muestra la categoría matcheada (usa el mismo classifier del backend). */
export function LiveTester({ categories }: Props) {
  const [text, setText] = useState('')

  const result = useMemo(() => (text.trim() ? classify(text, categories) : null), [text, categories])

  return (
    <section className="rounded-lg border border-surface-border bg-surface-card p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles className="size-4 text-brand-primary" />
        <h2 className="text-lg font-semibold text-text-base">Probador en vivo</h2>
      </div>
      <p className="text-xs text-text-muted">
        Escribe como lo escribiría un lead y mira a qué categoría matchearía con los aliases actuales.
      </p>
      <div className="space-y-1.5">
        <Label htmlFor="tester-input">Frase de prueba</Label>
        <Input
          id="tester-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Soy de Guadalajara"
        />
      </div>
      {text.trim() && (
        <div className="flex items-center gap-2 text-sm">
          {result ? (
            <>
              <Check className="size-4 text-success" />
              <span className="text-text-base">
                Match: <code className="font-medium">{result.categoryId}</code>
                <span className="text-text-muted"> (alias «{result.matchedAlias}»)</span>
              </span>
            </>
          ) : (
            <>
              <X className="size-4 text-destructive" />
              <span className="text-text-muted">Sin coincidencia — iría a fallback.</span>
            </>
          )}
        </div>
      )}
    </section>
  )
}