import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CifraQueLlena } from './cifra-que-llena'

afterEach(cleanup)

describe('CifraQueLlena', () => {
  it('se nombra por lo que hace y, al tocarla, elige', () => {
    const alElegir = vi.fn()
    render(
      <CifraQueLlena nombre="Usar 70,00 US$" alElegir={alElegir} descritaPor="destino">
        70,00 US$
      </CifraQueLlena>,
    )
    const cifra = screen.getByRole('button', { name: 'Usar 70,00 US$' })
    expect(cifra.textContent).toBe('70,00 US$')
    expect(cifra.getAttribute('type')).toBe('button')
    expect(cifra.getAttribute('aria-describedby')).toBe('destino')
    fireEvent.click(cifra)
    expect(alElegir).toHaveBeenCalledOnce()
  })

  it('es un botón nativo (Enter y Espacio lo activan) que no envía el formulario de la hoja', () => {
    const alEnviar = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
    const alElegir = vi.fn()
    render(
      <form onSubmit={alEnviar}>
        <CifraQueLlena nombre="Usar 30" alElegir={alElegir}>
          30
        </CifraQueLlena>
      </form>,
    )
    const cifra = screen.getByRole('button', { name: 'Usar 30' })
    expect(cifra.tagName).toBe('BUTTON')
    fireEvent.click(cifra)
    expect(alElegir).toHaveBeenCalledOnce()
    expect(alEnviar).not.toHaveBeenCalled()
  })

  it('apagada dice por qué y no elige', () => {
    const alElegir = vi.fn()
    render(
      <CifraQueLlena nombre="Usar 30" alElegir={alElegir} apagada="Guardando…">
        30
      </CifraQueLlena>,
    )
    const cifra = screen.getByRole('button', { name: 'Usar 30' })
    expect(cifra.hasAttribute('disabled')).toBe(true)
    expect(cifra.getAttribute('title')).toBe('Guardando…')
    fireEvent.click(cifra)
    expect(alElegir).not.toHaveBeenCalled()
  })
})
