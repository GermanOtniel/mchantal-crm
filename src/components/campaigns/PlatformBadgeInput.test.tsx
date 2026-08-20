import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PlatformBadgeInput } from './PlatformBadgeInput'

describe('PlatformBadgeInput', () => {
  it('agrega una plataforma con Enter', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<PlatformBadgeInput value={[]} onChange={onChange} />)
    const input = screen.getByRole('textbox')
    await user.type(input, 'Facebook{Enter}')
    expect(onChange).toHaveBeenCalledWith(['Facebook'])
  })

  it('agrega una plataforma con el botón Agregar', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<PlatformBadgeInput value={[]} onChange={onChange} />)
    await user.type(screen.getByRole('textbox'), 'Instagram')
    await user.click(screen.getByRole('button', { name: /Agregar/ }))
    expect(onChange).toHaveBeenCalledWith(['Instagram'])
  })

  it('no agrega duplicados (case-insensitive) ni vacíos', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<PlatformBadgeInput value={['Facebook']} onChange={onChange} />)
    const input = screen.getByRole('textbox')
    await user.type(input, 'facebook{Enter}')
    expect(onChange).not.toHaveBeenCalled()
    await user.type(input, '   {Enter}')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('quita una plataforma con el botón X del badge', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<PlatformBadgeInput value={['Facebook', 'Instagram']} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /Quitar Facebook/ }))
    expect(onChange).toHaveBeenCalledWith(['Instagram'])
  })

  it('normaliza espacios internos y extremos', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<PlatformBadgeInput value={[]} onChange={onChange} />)
    await user.type(screen.getByRole('textbox'), '  Google   Ads  {Enter}')
    expect(onChange).toHaveBeenCalledWith(['Google Ads'])
  })
})