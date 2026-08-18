import { useState, type KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

type Props = {
  aliases: string[]
  onChange: (aliases: string[]) => void
  className?: string
}

/** Input de aliases tipo "chips": escribe + Enter/coma para añadir; click en X para quitar. */
export function AliasInput({ aliases, onChange, className }: Props) {
  const [draft, setDraft] = useState('')

  function add() {
    const value = draft.trim()
    if (!value) return
    if (aliases.includes(value)) {
      setDraft('')
      return
    }
    onChange([...aliases, value])
    setDraft('')
  }

  function remove(alias: string) {
    onChange(aliases.filter((a) => a !== alias))
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      add()
    } else if (e.key === 'Backspace' && draft === '' && aliases.length > 0) {
      remove(aliases[aliases.length - 1])
    }
  }

  return (
    <div className={cn('flex flex-wrap items-center gap-1.5 rounded-md border border-surface-border bg-surface-card px-2 py-1.5', className)}>
      {aliases.map((alias) => (
        <span
          key={alias}
          className="inline-flex items-center gap-1 rounded-4xl bg-brand-secondary px-2 py-0.5 text-xs text-brand-secondary-text"
        >
          {alias}
          <button
            type="button"
            onClick={() => remove(alias)}
            className="hover:text-brand-primary"
            aria-label={`Quitar ${alias}`}
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={add}
        placeholder={aliases.length === 0 ? 'Escribe un alias y Enter…' : 'Otro alias…'}
        className="flex-1 min-w-[120px] bg-transparent text-sm text-text-base outline-none placeholder:text-text-muted"
      />
    </div>
  )
}