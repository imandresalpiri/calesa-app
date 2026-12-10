import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Opciones } from './opciones'

afterEach(() => {
  cleanup()
})

const OPCIONES = [
  { valor: 'web', etiqueta: 'Web', icono: <svg data-testid="icono-web" /> },
  { valor: 'feria', etiqueta: 'Feria' },
] as const

function montar(cambios: Partial<Parameters<typeof Opciones<'web' | 'feria'>>[0]> = {}) {
  const alCambiar = vi.fn()
  render(
    <Opciones
      etiqueta="Origen"
      opciones={OPCIONES}
      valor={null}
      alCambiar={alCambiar}
      id="origen"
      {...cambios}
    />,
  )
  return { alCambiar }
}

describe('Opciones', () => {
  it('son radios con su nombre: elegir avisa el valor, y el icono va junto a la etiqueta', () => {
    const { alCambiar } = montar({ forma: 'chips' })
    fireEvent.click(screen.getByRole('radio', { name: 'Feria' }))
    expect(alCambiar).toHaveBeenCalledWith('feria')
    expect(screen.getByTestId('icono-web')).toBeTruthy()
  })

  it('el id va en el elegido o, sin elección, en el primero (lo que enfoca quien lleva el foco)', () => {
    montar()
    expect(screen.getByRole('radio', { name: 'Web' }).id).toBe('origen')
    cleanup()
    montar({ valor: 'feria' })
    expect(screen.getByRole('radio', { name: 'Feria' }).id).toBe('origen')
    expect(screen.getByRole('radio', { name: 'Web' }).id).toBe('')
  })

  it('el error se dice debajo y marca sólo el radio con el id, descrito por el motivo', () => {
    montar({ valor: 'feria', error: 'Elige de dónde viene el lead.' })
    const feria = screen.getByRole('radio', { name: 'Feria' })
    expect(feria.getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByRole('radio', { name: 'Web' }).getAttribute('aria-invalid')).toBeNull()
    expect(feria).toHaveAccessibleDescription('Elige de dónde viene el lead.')
  })

  it('una apagada no se elige y las demás sí', () => {
    const { alCambiar } = montar({ apagadas: ['web'] })
    const web = screen.getByRole('radio', { name: 'Web' })
    expect(web).toHaveProperty('disabled', true)
    fireEvent.click(web)
    expect(alCambiar).not.toHaveBeenCalled()
    expect(screen.getByRole('radio', { name: 'Feria' })).toHaveProperty('disabled', false)
  })

  it('sin error ni id, como siempre: ningún radio inválido ni con id', () => {
    montar({ id: undefined })
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio.getAttribute('aria-invalid')).toBeNull()
      expect(radio.id).toBe('')
    }
  })
})
