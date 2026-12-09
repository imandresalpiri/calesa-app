import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ContextoDeLaVistaPrevia } from './hueco-de-la-vista-previa'
import { PasoDePrivada, PasosDeLaHoja, TarjetaDelClienteDeSoloLectura } from './pasos-de-la-hoja'
import { ProveedorDeLaRanuraDeLaCabecera } from './ranura-de-la-cabecera'

function montar({
  vistaPrevia = true,
  clase = 'preventa',
  cliente = <TarjetaDelClienteDeSoloLectura nombre={null} />,
  privada = null,
  estado,
  estadoConTab,
}: {
  vistaPrevia?: boolean
  clase?: 'preventa' | 'final'
  cliente?: ReactNode
  privada?: ReactNode
  estado?: ReactNode
  estadoConTab?: boolean
} = {}) {
  const cambios = vi.fn<(e: UrlUpdateEvent) => void>()
  const nav = (
    <ProveedorDeLaRanuraDeLaCabecera>
      <PasosDeLaHoja clase={clase} cliente={cliente} estado={estado} estadoConTab={estadoConTab} />
      <PasoDePrivada privada={privada} />
    </ProveedorDeLaRanuraDeLaCabecera>
  )
  render(
    <NuqsTestingAdapter onUrlUpdate={cambios}>
      {vistaPrevia ? (
        <ContextoDeLaVistaPrevia value={{ dibujar: () => null } as never}>
          {nav}
        </ContextoDeLaVistaPrevia>
      ) : (
        nav
      )}
    </NuqsTestingAdapter>,
  )
  return cambios
}

afterEach(cleanup)

const pasos = () =>
  [
    ...screen.getByRole('navigation', { name: 'Pasos de la hoja' }).querySelectorAll('[data-paso]'),
  ].map((p) => p.textContent)

describe('PasosDeLaHoja', () => {
  it('«Hoja · Preventa», «Cliente» y «Vista previa»; no hay «Oficina», «Vehículo» ni botón de la hoja', () => {
    montar()
    expect(pasos()).toEqual(['Hoja · Preventa', 'Cliente', 'Vista previa'])
    for (const quitado of ['Oficina', 'Vehículo']) {
      expect(screen.queryByText(quitado)).toBeNull()
    }
    expect(screen.getByRole('button', { name: 'Vista previa' }).tabIndex).toBe(-1)
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('una final dice «Hoja · Final»', () => {
    montar({ clase: 'final' })
    expect(pasos()[0]).toBe('Hoja · Final')
  })

  it('con el modal del estado, «Hoja» es el paso en que se está y lo abre por la URL', async () => {
    const cambios = montar({ estado: <span>el modal</span> })
    const hoja = screen.getByRole('button', { name: 'Hoja · Preventa' })
    expect(hoja.getAttribute('aria-current')).toBe('step')
    expect(hoja.tabIndex).toBe(-1)
    expect(screen.getByText('el modal')).toBeDefined()
    fireEvent.click(hoja)
    await waitFor(() => {
      expect(cambios.mock.calls.at(-1)?.[0].searchParams.get('panel')).toBe(
        'estado-de-la-cotizacion',
      )
    })
  })

  it('en una guardada, «Hoja» va en el orden de Tab', () => {
    montar({ clase: 'final', estado: null, estadoConTab: true })
    expect(screen.getByRole('button', { name: 'Hoja · Final' }).tabIndex).toBe(0)
  })

  it('«Vista previa» abre su panel por la URL', async () => {
    const cambios = montar()
    fireEvent.click(screen.getByRole('button', { name: 'Vista previa' }))
    await waitFor(() => {
      expect(cambios.mock.calls.at(-1)?.[0].searchParams.get('panel')).toBe('vista-previa')
    })
  })

  it('sin la vista previa, sólo la hoja y el cliente', () => {
    montar({ vistaPrevia: false })
    expect(pasos()).toEqual(['Hoja · Preventa', 'Cliente'])
  })

  it('«Privada» (el interruptor de la hoja nueva) es la cuarta tarjeta, en la ranura de los pasos', () => {
    montar({ privada: <button type="button">Privada</button> })
    expect(pasos()).toEqual(['Hoja · Preventa', 'Cliente', 'Vista previa', 'Privada'])
    expect(
      document.querySelector('[data-ranura-de-los-pasos] > [data-paso="privada"]'),
    ).not.toBeNull()
  })

  it('la tarjeta del cliente de sólo lectura lleva su nombre; sin él, «Cliente», con el punto gris', () => {
    montar({ cliente: <TarjetaDelClienteDeSoloLectura nombre="Ana Pérez" /> })
    const tarjeta = document.querySelector('[data-paso="cliente"]')
    expect(tarjeta?.textContent).toBe('Ana Pérez')
    expect(tarjeta?.querySelector('[data-hecho]')).not.toBeNull()
    cleanup()
    montar()
    expect(document.querySelector('[data-paso="cliente"] [data-hecho]')).toBeNull()
  })
})
