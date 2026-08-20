import { useState, type KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type PlatformBadgeInputProps = {
  value: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  inputId?: string
  disabled?: boolean
}

/** Normaliza un nombre de plataforma: trim, colapsa espacios internos. */
function normalize(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ')
}

export function PlatformBadgeInput({
  value,
  onChange,
  placeholder = 'Escribe una plataforma y presiona Enter',
  inputId = 'platform-input',
  disabled = false,
}: PlatformBadgeInputProps) {
  const [draft, setDraft] = useState('')

  function add() {
    const name = normalize(draft)
    if (!name) return
    const lower = name.toLowerCase()
    if (value.some((p) => p.toLowerCase() === lower)) {
      setDraft('')
      return
    }
    onChange([...value, name])
    setDraft('')
  }

  function removeAt(index: number) {
    onChange(value.filter((_, i) => i !== index))
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault()
      add()
      return
    }
    if (event.key === 'Backspace' && draft === '' && value.length > 0) {
      event.preventDefault()
      removeAt(value.length - 1)
    }
  }

  return (
    <div
      className={cn(
        'flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-surface-border bg-surface-card px-2 py-1.5',
        'focus-within:border-brand-primary/50',
      )}
    >
      {value.map((platform, index) => (
        <Badge
          key={`${platform}-${index}`}
          variant="secondary"
          className="gap-1 pr-1 text-text-base"
        >
          {platform}
          <button
            type="button"
            onClick={() => removeAt(index)}
            disabled={disabled}
            aria-label={`Quitar ${platform}`}
            className="inline-flex size-4 items-center justify-center rounded-sm text-text-muted hover:text-text-base disabled:opacity-50"
          >
            <X className="size-3" />
          </button>
        </Badge>
      ))}
      <Input
        id={inputId}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={value.length === 0 ? placeholder : 'Agregar otra…'}
        disabled={disabled}
        className="h-7 flex-1 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={add}
        disabled={disabled || !normalize(draft)}
        className="h-7"
      >
        Agregar
      </Button>
    </div>
  )
}