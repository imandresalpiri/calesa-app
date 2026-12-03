import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { VolverArriba } from './volver-arriba'

function Pantalla() {
  const barra = useRef<HTMLDivElement>(null)
  return (
    <>
      <div ref={barra} role="group" aria-label="Barra del listado" tabIndex={-1} />
      <div data-flotantes="" />
      <VolverArriba destino={barra} />
    </>
  )
}

const desplazarA = (y: number) =>
  act(() => {
    vi.stubGlobal('scrollY', y)
    window.dispatchEvent(new Event('scroll'))
  })

let reducido = false
const irA = vi.fn()

beforeEach(() => {
  reducido = false
  irA.mockClear()
  vi.stubGlobal('innerHeight', 800)
  vi.stubGlobal('scrollY', 0)
  vi.stubGlobal('scrollTo', irA)
  vi.stubGlobal('matchMedia', () => ({ matches: reducido }))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const boton = () => screen.findByRole('button', { name: 'Volver arriba', hidden: true })

describe('«Volver arriba»', () => {
  it('va con los flotantes y guarda su lugar, invisible hasta bajar una pantalla', async () => {
    render(<Pantalla />)
    const volver = await boton()
    expect(volver.parentElement?.hasAttribute('data-flotantes')).toBe(true)
    expect(volver.className.split(' ')).toContain('invisible')
    desplazarA(799)
    expect(volver.className.split(' ')).toContain('invisible')
    desplazarA(800)
    expect(volver.className.split(' ')).not.toContain('invisible')
  })

  it('lleva al inicio y deja el foco en la barra del listado', async () => {
    render(<Pantalla />)
    desplazarA(2000)
    fireEvent.click(await boton())
    expect(irA).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Barra del listado')
  })

  it('con movimiento reducido no anima', async () => {
    reducido = true
    render(<Pantalla />)
    desplazarA(2000)
    fireEvent.click(await boton())
    expect(irA).toHaveBeenCalledWith({ top: 0, behavior: 'instant' })
  })
})
