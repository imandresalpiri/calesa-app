import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { NuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EstadoDeLaCotizacion } from '../../../entities/final/estado'
import { ContextoDeLosCambios } from '../../hoja/components/menu-de-la-guardada/contexto'
import { ModalDeEstado } from './modal-de-estado'

afterEach(cleanup)

const preventa = (permiso: boolean): EstadoDeLaCotizacion => ({
  clase: 'preventa',
  requisitos: [
    { clave: 'vehiculo', cumplido: true },
    { clave: 'cliente', cumplido: false },
    { clave: 'permiso', cumplido: permiso },
  ],
  boton: permiso ? { motivo: null } : null,
})

function montar(estado: EstadoDeLaCotizacion, hayCambios = false) {
  const alActualizar = vi.fn<OnUrlUpdateFunction>()
  render(
    <NuqsTestingAdapter onUrlUpdate={alActualizar}>
      <ContextoDeLosCambios value={hayCambios}>
        <ModalDeEstado abierto alCerrar={() => undefined} estado={estado} />
      </ContextoDeLosCambios>
    </NuqsTestingAdapter>,
  )
  return alActualizar
}

const marcar = () => screen.queryByRole('button', { name: 'Marcar final…' })

describe('<ModalDeEstado>', () => {
  it('sin el permiso dice a quién pedirlo y no hay botón', () => {
    montar(preventa(false))
    expect(
      screen.getByText('Para marcarla final, pídeselo a quien administra los roles.'),
    ).toBeDefined()
    expect(marcar()).toBeNull()
  })

  it('«Marcar final…» cambia el panel por el de marcar', async () => {
    const alActualizar = montar(preventa(true))
    fireEvent.click(screen.getByRole('button', { name: 'Marcar final…' }))
    await waitFor(() =>
      expect(alActualizar.mock.lastCall?.[0].searchParams.get('panel')).toBe('marcar-final'),
    )
  })

  it('con cambios sin guardar está apagado y dice por qué', () => {
    montar(preventa(true), true)
    expect(marcar()?.hasAttribute('disabled')).toBe(true)
    expect(screen.getByText('Para marcarla final, guarda los cambios.')).toBeDefined()
  })

  it('una final dice quién la marcó y que el vehículo queda con su lead', () => {
    montar({ clase: 'final', marca: { por: 'Dora', el: '2026-12-08T15:00:00Z' } })
    expect(screen.getByText('Es final.')).toBeDefined()
    expect(screen.getByText(/^Dora la marcó final el /)).toBeDefined()
    expect(screen.getByText('El vehículo queda con su lead.')).toBeDefined()
    expect(marcar()).toBeNull()
  })
})
