import { useState, useRef, useEffect } from 'react'
import { X, ChevronDown } from 'lucide-react'

type Option = { id: string; label: string }

type Props = {
  options: Option[]
  selected: string[]
  onChange: (selected: string[]) => void
  placeholder?: string
}

/** Select buscador multi-selección: escribe para filtrar, click para añadir, chips para quitar. */
export function CategoryPicker({ options, selected, onChange, placeholder = 'Busca y selecciona categorías…' }: Props) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const filtered = options.filter(
    (o) => o.label.toLowerCase().includes(query.toLowerCase()) && !selected.includes(o.id)
  )

  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
  }
  function remove(id: string) {
    onChange(selected.filter((x) => x !== id))
  }

  return (
    <div ref={ref} className="relative">
      <div
        className="flex flex-wrap items-center gap-1.5 rounded-md border border-surface-border bg-surface-card px-2 py-1.5 cursor-text"
        onClick={() => setOpen(true)}
      >
        {selected.map((id) => {
          const opt = options.find((o) => o.id === id)
          return (
            <span key={id} className="inline-flex items-center gap-1 rounded-4xl bg-brand-secondary px-2 py-0.5 text-xs text-brand-secondary-text">
              {opt?.label ?? id}
              <button type="button" onClick={(e) => { e.stopPropagation(); remove(id) }} className="hover:text-brand-primary" aria-label={`Quitar ${opt?.label ?? id}`}>
                <X className="size-3" />
              </button>
            </span>
          )
        })}
        <input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          placeholder={selected.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[140px] bg-transparent text-sm text-text-base outline-none placeholder:text-text-muted"
        />
        <ChevronDown className="size-4 text-text-muted shrink-0" />
      </div>
      {open && (
        <div className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-md border border-surface-border bg-surface-card shadow-md">
          {filtered.length === 0 ? (
            <p className="px-3 py-2 text-xs text-text-muted">Sin coincidencias.</p>
          ) : (
            filtered.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => { toggle(o.id); setQuery('') }}
                className="flex w-full items-center px-3 py-1.5 text-left text-sm text-text-base hover:bg-muted"
              >
                {o.label}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}