import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { LiveTester } from './LiveTester'

const CATS = [
  { id: 'jalisco', label: 'Jalisco', aliases: ['jalisco', 'guadalajara', 'gdl'] },
  { id: 'nuevo_leon', label: 'Nuevo León', aliases: ['nuevo leon', 'monterrey', 'mty'] },
]

describe('LiveTester', () => {
  it('muestra la categoría matcheada al escribir', () => {
    render(<LiveTester categories={CATS} />)
    const input = screen.getByPlaceholderText('Soy de Guadalajara')
    fireEvent.change(input, { target: { value: 'Soy de Guadalajara' } })
    expect(screen.getByText('Match:')).toBeInTheDocument()
    expect(screen.getByText('jalisco')).toBeInTheDocument()
  })

  it('muestra "sin coincidencia" cuando no matchea', () => {
    render(<LiveTester categories={CATS} />)
    fireEvent.change(screen.getByPlaceholderText('Soy de Guadalajara'), { target: { value: 'xyz qwerty' } })
    expect(screen.getByText(/Sin coincidencia/)).toBeInTheDocument()
  })
})