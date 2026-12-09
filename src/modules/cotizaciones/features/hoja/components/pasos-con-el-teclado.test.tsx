import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { NuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ContextoDeLaVistaPrevia } from './hueco-de-la-vista-previa'
import { PasosConElTeclado } from './pasos-con-el-teclado'

afterEach(cleanup)

// La hoja nueva: «Vista previa» y el estado de la cotización tienen que poder abrirse con el teclado (sus pasos van fuera del orden de Tab).
describe('<PasosConElTeclado>', () => {
  it.each([
    ['Vista previa', 'panel=vista-previa'],
    ['Estado de la cotización', 'panel=estado-de-la-cotizacion'],
  ])('con el hueco, «%s» en el orden de Tab abre ?%s', async (nombre, panel) => {
    const alActualizar = vi.fn<OnUrlUpdateFunction>()
    render(
      <ContextoDeLaVistaPrevia value={{ dibujar: () => null }}>
        <NuqsTestingAdapter onUrlUpdate={alActualizar}>
          <PasosConElTeclado />
        </NuqsTestingAdapter>
      </ContextoDeLaVistaPrevia>,
    )
    const boton = screen.getByRole('button', { name: nombre })
    expect(boton.tabIndex).toBe(0)
    fireEvent.click(boton)
    await waitFor(() => expect(alActualizar.mock.lastCall?.[0].queryString).toContain(panel))
  })

  it('sin el hueco, nada', () => {
    const { container } = render(
      <NuqsTestingAdapter>
        <PasosConElTeclado />
      </NuqsTestingAdapter>,
    )
    expect(container.innerHTML).toBe('')
  })
})
