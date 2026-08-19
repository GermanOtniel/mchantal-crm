import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { LeadQASummary } from './LeadQASummary'
import type { LeadQAItem } from '@/lib/api/leads'

vi.mock('@/lib/formatRelativeTime', () => ({
  formatRelativeTime: (iso: string) => `rel:${iso}`,
}))

const items: LeadQAItem[] = [
  { storeAs: 'motivo', prompt: 'Motivo de contacto', value: 'Cotizar curso' },
  { storeAs: 'edad', prompt: 'Edad del niño', value: '4 años' },
]

describe('LeadQASummary', () => {
  it('renderiza el prompt (etiqueta) y el value (primario) por cada item', () => {
    render(<LeadQASummary items={items} />)
    expect(screen.getByText('Motivo de contacto')).toBeInTheDocument()
    expect(screen.getByText('Cotizar curso')).toBeInTheDocument()
    expect(screen.getByText('Edad del niño')).toBeInTheDocument()
    expect(screen.getByText('4 años')).toBeInTheDocument()
  })

  it('muestra el estado vacío cuando no hay items', () => {
    render(<LeadQASummary items={[]} />)
    expect(screen.getByText('Sin respuestas capturadas.')).toBeInTheDocument()
  })
})