import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AvisoDelVehiculo } from '../../../../entities/avisos-del-vehiculo'
import type { DatosDelAviso } from '../../../../entities/subasta-cerrada'
import { AvisosDelVehiculo } from './avisos-del-vehiculo'

type DelModal = { abierto: boolean; alCotizarIgual: () => void }
const modal = vi.fn<(props: DelModal) => void>()
vi.mock('./diferidos', () => ({
  ModalDeAvisosDelVehiculoDiferido: (props: DelModal) => {
    modal(props)
    return props.abierto ? (
      <button type="button" onClick={props.alCotizarIgual}>
        Cotizar igual
      </button>
    ) : null
  },
}))
const avisarError = vi.fn()
vi.mock('@/shared/ui/toasts', () => ({ avisarError: (e: unknown) => avisarError(e) }))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const SUBASTA: AvisoDelVehiculo = {
  tipo: 'subasta_cerrada',
  datos: { situacion: 'sin_resolver' } as DatosDelAviso,
}

function montar(avisos: AvisoDelVehiculo[], url = '?origen=o') {
  const cambios: UrlUpdateEvent[] = []
  render(
    <NuqsTestingAdapter searchParams={url} onUrlUpdate={(cambio) => cambios.push(cambio)} hasMemory>
      <AvisosDelVehiculo avisos={avisos} hrefLaGanamos="/logistica/x?ganada=si" />
    </NuqsTestingAdapter>,
  )
  return { cambios }
}

// docs/GLOSARIO.md › «Avisos del vehículo».
describe('AvisosDelVehiculo', () => {
  it('el botón nombra el aviso de más peso en su tono y abre su modal por la URL', async () => {
    const { cambios } = montar([SUBASTA, { tipo: 'no_se_puede_usar' }])
    const boton = screen.getByRole('button', { name: 'No se puede usar (2)' })
    expect(boton.getAttribute('data-avisos-del-vehiculo')).toBe('peligro')
    expect(boton.getAttribute('aria-haspopup')).toBe('dialog')
    expect(modal).not.toHaveBeenCalled()
    fireEvent.click(boton)
    await waitFor(() => {
      expect(cambios.at(-1)?.searchParams.get('panel')).toBe('avisos-del-vehiculo')
    })
    expect(modal).toHaveBeenLastCalledWith(expect.objectContaining({ abierto: true }))
  })

  it('«Cotizar igual» cierra el modal y deja el botón neutro con cuántos hay', async () => {
    montar([SUBASTA], '?origen=o&panel=avisos-del-vehiculo')
    expect(screen.getByRole('button', { name: 'Subasta cerrada' })).toBeTruthy()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cotizar igual' }))
      await Promise.resolve()
    })
    const boton = screen.getByRole('button', { name: 'Avisos: 1' })
    expect(boton.getAttribute('data-avisos-del-vehiculo')).toBe('neutro')
    expect(modal).toHaveBeenLastCalledWith(expect.objectContaining({ abierto: false }))
  })

  it('sin avisos no hay botón, y abierto así desde la URL se cierra con un aviso', async () => {
    const { cambios } = montar([], '?origen=o&panel=avisos-del-vehiculo')
    expect(screen.queryByRole('button')).toBeNull()
    expect(avisarError).toHaveBeenCalledWith(
      expect.objectContaining({ mensaje: 'El vehículo ya no tiene avisos.' }),
    )
    await waitFor(() => {
      expect(cambios.at(-1)?.searchParams.get('panel')).toBeNull()
    })
    expect(cambios).not.toHaveLength(0)
  })
})
