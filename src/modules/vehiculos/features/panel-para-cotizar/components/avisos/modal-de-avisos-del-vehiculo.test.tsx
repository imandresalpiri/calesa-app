import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AvisoDelVehiculo } from '../../../../entities/avisos-del-vehiculo'
import type { DatosDelAviso } from '../../../../entities/subasta-cerrada'
import type { ResultadoDelRefresco } from '../../../subasta/hooks/use-refresco-de-subasta'
import { ModalDeAvisosDelVehiculo } from './modal-de-avisos-del-vehiculo'

const push = vi.fn()
const refresh = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh }) }))

const consultar = vi.fn<() => Promise<ResultadoDelRefresco | null>>()
vi.mock('../../../subasta/hooks/use-refresco-de-subasta', () => ({
  useRefrescoDeSubasta: () => ({ consultar, refrescar: vi.fn(), enCurso: false }),
  resumenDelRefresco: () => 'Subasta actualizada.',
}))

// Como el hook: al lograrlo, llama a `alLograrlo`.
const logrado: { alLograrlo?: (() => void) | undefined } = {}
const marcar = vi.fn(() => {
  logrado.alLograrlo?.()
  return Promise.resolve()
})
vi.mock('../../../situacion/hooks/use-no-ganada', () => ({
  useNoGanada: (opciones: { alLograrlo?: () => void }) => {
    logrado.alLograrlo = opciones.alLograrlo
    return { marcar, enviando: false, conflicto: null, error: null }
  },
}))
vi.mock('@/shared/ui/toasts', () => ({ avisarExito: vi.fn(), avisarError: vi.fn() }))

const enLinea = { valor: true }
vi.mock('@/shared/ui/use-en-linea', () => ({ useEnLinea: () => enLinea.valor }))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  enLinea.valor = true
})

const DATOS: DatosDelAviso = {
  vehiculoId: '00000000-0000-4000-8000-000000000001',
  origenId: '00000000-0000-4000-8000-0000000000aa',
  nombreDelOrigen: 'Subasta',
  situacion: 'sin_resolver',
  cierre: '2026-11-10T18:30:00.000Z',
  estadoDelPatio: null,
  actualizadoEn: '2026-11-10T19:00:00.000Z',
  entrada: '58540656',
  puedeRefrescar: true,
  puedeConfigurar: true,
  puedeResolver: true,
}

const alCotizarIgual = vi.fn()
const alPasarAlPanel = vi.fn()

function montar(cambios: Partial<DatosDelAviso> = {}, otros: AvisoDelVehiculo[] = []) {
  render(
    <ModalDeAvisosDelVehiculo
      abierto
      alCerrar={vi.fn()}
      avisos={[{ tipo: 'subasta_cerrada', datos: { ...DATOS, ...cambios } }, ...otros]}
      hrefLaGanamos="/logistica/x?ganada=si"
      alCotizarIgual={alCotizarIgual}
      alPasarAlPanel={alPasarAlPanel}
      focoAlCerrar={undefined}
    />,
  )
}

const renglon = () => {
  const r = document.querySelector<HTMLElement>('[data-aviso="subasta-cerrada"]')
  if (r === null) throw new Error('sin el renglón de la subasta')
  return r
}

async function abrirElMenu() {
  const boton = screen.getByRole('button', { name: 'Más acciones: Subasta cerrada' })
  act(() => {
    fireEvent.pointerDown(boton)
    fireEvent.mouseDown(boton)
    fireEvent.click(boton)
  })
  await waitFor(() => {
    expect(screen.getAllByRole('menuitem').length).toBeGreaterThan(0)
  })
  return screen.getAllByRole('menuitem').map((m) => m.textContent)
}

const fallo = (
  cambios: Partial<Extract<ResultadoDelRefresco, { ok: false }>>,
): ResultadoDelRefresco => ({
  ok: false,
  mensaje: 'apibara no respondió.',
  reintentable: true,
  revisarIntegracion: false,
  conflicto: false,
  error: null,
  ...cambios,
})

describe('ModalDeAvisosDelVehiculo', () => {
  it('dice cuándo cerró la subasta y su situación, con refrescar a la vista y lo demás en el «⋯»', async () => {
    montar()
    expect(screen.getByRole('dialog', { name: 'Avisos del vehículo' })).toBeTruthy()
    expect(renglon().textContent).toContain('La subasta de este vehículo cerró el')
    expect(renglon().textContent).toContain('Situación: Sin resolver.')
    expect(within(renglon()).getByRole('button', { name: 'Refrescar la subasta' })).toBeTruthy()
    expect(within(renglon()).queryByRole('button', { name: 'No la ganamos' })).toBeNull()
    expect(await abrirElMenu()).toEqual(['La ganamos', 'No la ganamos', 'Elegir otro vehículo'])
    expect(screen.getByRole('menuitem', { name: 'La ganamos' }).getAttribute('href')).toBe(
      '/logistica/x?ganada=si',
    )
    expect(screen.getByRole('button', { name: 'Cotizar igual' })).toBeTruthy()
  })

  it('sin fecha lo dice sin fecha', () => {
    montar({ cierre: null })
    expect(renglon().textContent).toContain('La subasta de este vehículo ya cerró.')
  })

  it('sin poder refrescar, «La ganamos» es la principal', () => {
    montar({ puedeRefrescar: false })
    expect(screen.getByRole('link', { name: 'La ganamos' }).getAttribute('href')).toBe(
      '/logistica/x?ganada=si',
    )
  })

  it('sin permiso para refrescar ni resolver, sólo elegir otro y a quién pedirlo', () => {
    montar({ puedeRefrescar: false, puedeResolver: false })
    expect(screen.queryByRole('button', { name: 'Refrescar la subasta' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'La ganamos' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Más acciones/ })).toBeNull()
    expect(screen.getByText(/pídeselo a quien administra los roles/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Elegir otro vehículo' })).toBeTruthy()
  })

  it('«En subasta» con el cierre vencido no nombra una situación ni ofrece resolver', async () => {
    montar({ situacion: 'en_subasta' })
    expect(renglon().textContent).not.toContain('Situación')
    expect(await abrirElMenu()).toEqual(['Elegir otro vehículo'])
  })

  it('sin avisos lo dice', () => {
    render(
      <ModalDeAvisosDelVehiculo
        abierto
        alCerrar={vi.fn()}
        avisos={[]}
        hrefLaGanamos="/x"
        alCotizarIgual={vi.fn()}
        alPasarAlPanel={vi.fn()}
        focoAlCerrar={undefined}
      />,
    )
    expect(screen.getByText('El vehículo ya no tiene avisos.')).toBeTruthy()
  })
})

describe('ModalDeAvisosDelVehiculo: sus acciones', () => {
  it('«Cotizar igual» lo avisa a quien abrió el modal', () => {
    montar()
    fireEvent.click(screen.getByRole('button', { name: 'Cotizar igual' }))
    expect(alCotizarIgual).toHaveBeenCalledTimes(1)
  })

  it('«Elegir otro vehículo» pasa al panel en «Cierre subasta»', async () => {
    montar()
    await abrirElMenu()
    act(() => {
      fireEvent.click(screen.getByRole('menuitem', { name: 'Elegir otro vehículo' }))
    })
    expect(alPasarAlPanel).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledTimes(1)
    const destino = String(push.mock.calls[0]?.[0])
    expect(destino).toContain('panel=vehiculo')
    expect(destino).toContain('lista=cierre')
  })

  it('«No la ganamos» marca y, al lograrlo, vuelve a leer la página', async () => {
    montar()
    await abrirElMenu()
    act(() => {
      fireEvent.click(screen.getByRole('menuitem', { name: 'No la ganamos' }))
    })
    await waitFor(() => {
      expect(refresh).toHaveBeenCalled()
    })
    expect(marcar).toHaveBeenCalledWith(true)
  })

  it('un vehículo que no se puede usar va primero y su salida abre el panel sin lista', () => {
    montar({}, [{ tipo: 'no_se_puede_usar' }])
    const renglones = screen.getAllByRole('listitem')
    expect(renglones[0]?.textContent).toContain('No se puede usar ese vehículo.')
    fireEvent.click(
      within(renglones[0] as HTMLElement).getByRole('button', { name: 'Elegir otro vehículo' }),
    )
    const destino = String(push.mock.calls[0]?.[0])
    expect(destino).toContain('panel=vehiculo')
    expect(destino).not.toContain('lista=')
  })

  it('sin red las acciones se apagan con su motivo y «Cotizar igual» sigue', () => {
    enLinea.valor = false
    montar({ puedeRefrescar: false })
    const motivo = screen.getByText('Sin conexión: vuelve a intentarlo cuando vuelva la red.')
    const laGanamos = screen.getByRole('button', { name: 'La ganamos' })
    expect(laGanamos.hasAttribute('disabled')).toBe(true)
    expect(laGanamos.getAttribute('aria-describedby')).toBe(motivo.id)
    const mas = screen.getByRole('button', { name: 'Más acciones: Subasta cerrada' })
    expect(mas.hasAttribute('disabled') || mas.getAttribute('aria-disabled') === 'true').toBe(true)
    expect(screen.getByRole('button', { name: 'Cotizar igual' }).hasAttribute('disabled')).toBe(
      false,
    )
  })

  it('sin red no se puede refrescar', () => {
    enLinea.valor = false
    montar()
    expect(
      screen.getByRole('button', { name: 'Refrescar la subasta' }).hasAttribute('disabled'),
    ).toBe(true)
  })
})

describe('ModalDeAvisosDelVehiculo: refrescar la subasta', () => {
  const pedir = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Refrescar la subasta' }))
  }

  it('avisa que gasta cuota, en el mismo renglón, y no consulta hasta confirmar', async () => {
    consultar.mockResolvedValue({ ok: true, actualizadoEn: 'v2', actualizados: 3, conservados: [] })
    montar()
    pedir()
    expect(within(renglon()).getByText(/gasta cuota/)).toBeTruthy()
    expect(consultar).not.toHaveBeenCalled()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Sí, refrescar' }))
      await Promise.resolve()
    })
    expect(consultar).toHaveBeenCalledTimes(1)
    expect(refresh).toHaveBeenCalled()
  })

  it('«No, volver» deja todo como estaba sin consultar', () => {
    montar()
    pedir()
    fireEvent.click(screen.getByRole('button', { name: 'No, volver' }))
    expect(consultar).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Refrescar la subasta' })).toBeTruthy()
  })

  it('un fallo del momento ofrece «Reintentar» y vuelve a consultar', async () => {
    consultar.mockResolvedValueOnce(fallo({}))
    montar()
    pedir()
    fireEvent.click(screen.getByRole('button', { name: 'Sí, refrescar' }))
    expect(await screen.findByText('apibara no respondió.')).toBeTruthy()
    consultar.mockResolvedValueOnce({
      ok: true,
      actualizadoEn: 'v2',
      actualizados: 0,
      conservados: [],
    })
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    await waitFor(() => {
      expect(consultar).toHaveBeenCalledTimes(2)
    })
  })

  it('sin cuota no ofrece «Reintentar» y manda a Integraciones a quien puede', async () => {
    consultar.mockResolvedValueOnce(
      fallo({ mensaje: 'Se acabó la cuota.', reintentable: false, revisarIntegracion: true }),
    )
    montar()
    pedir()
    fireEvent.click(screen.getByRole('button', { name: 'Sí, refrescar' }))
    expect(await screen.findByText('Se acabó la cuota.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Reintentar' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Ir a Integraciones' }))
    expect(String(push.mock.calls[0]?.[0])).toContain('integraciones')
  })

  it('sin permiso para configurar, la cuota agotada no ofrece Integraciones', async () => {
    consultar.mockResolvedValueOnce(
      fallo({ mensaje: 'Se acabó la cuota.', reintentable: false, revisarIntegracion: true }),
    )
    montar({ puedeConfigurar: false })
    pedir()
    fireEvent.click(screen.getByRole('button', { name: 'Sí, refrescar' }))
    expect(await screen.findByText('Se acabó la cuota.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Ir a Integraciones' })).toBeNull()
  })

  it('un conflicto vuelve a leer la página antes de reintentar', async () => {
    consultar.mockResolvedValueOnce(
      fallo({ mensaje: 'Ana cambió este vehículo.', conflicto: true }),
    )
    montar()
    pedir()
    fireEvent.click(screen.getByRole('button', { name: 'Sí, refrescar' }))
    expect(await screen.findByText('Ana cambió este vehículo.')).toBeTruthy()
    expect(refresh).toHaveBeenCalled()
  })
})
