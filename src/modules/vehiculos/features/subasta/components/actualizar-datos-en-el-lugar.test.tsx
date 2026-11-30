import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ResultadoDelRefresco } from '../hooks/use-refresco-de-subasta'
import type { EntradaDelRefresco } from '../hooks/use-refresco-en-el-lugar'
import { ActualizarDatosEnElLugar } from './actualizar-datos-en-el-lugar'

const consultar = vi.fn<(version?: string) => Promise<ResultadoDelRefresco | null>>()
vi.mock('../hooks/use-refresco-de-subasta', () => ({
  useRefrescoDeSubasta: () => ({ consultar, refrescar: vi.fn(), enCurso: false }),
}))

const { avisar, avisarExito, avisarError } = vi.hoisted(() => ({
  avisar: vi.fn(),
  avisarExito: vi.fn(),
  avisarError: vi.fn(),
}))
vi.mock('@/shared/ui/toasts', () => ({ avisar, avisarExito, avisarError }))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const TITULO = 'Actualizar datos del vehículo · Última: hace 2 horas'

const DATOS: EntradaDelRefresco = {
  vehiculoId: '00000000-0000-4000-8000-000000000001',
  origenId: '00000000-0000-4000-8000-0000000000aa',
  entrada: '58540656',
  actualizadoEn: 'v1',
  puedeConfigurar: true,
}

const escrito = (actualizados: number): ResultadoDelRefresco => ({
  ok: true,
  actualizadoEn: 'v2',
  actualizados,
  conservados: [],
})

const fallo = (cambios: Partial<Extract<ResultadoDelRefresco, { ok: false }>>) =>
  ({
    ok: false,
    mensaje: 'Se acabó la cuota.',
    reintentable: false,
    revisarIntegracion: true,
    conflicto: false,
    error: null,
    ...cambios,
  }) satisfies ResultadoDelRefresco

function montar(cambios: { datos?: Partial<EntradaDelRefresco>; motivo?: string | null } = {}) {
  const alActualizar = vi.fn()
  render(
    <ActualizarDatosEnElLugar
      datos={{ ...DATOS, ...cambios.datos }}
      titulo={TITULO}
      motivo={cambios.motivo ?? null}
      alActualizar={alActualizar}
    />,
  )
  return alActualizar
}

async function confirmar() {
  fireEvent.click(screen.getByRole('button', { name: TITULO }))
  expect(await screen.findByText(/gasta cuota\. ¿Actualizar ahora\?/)).toBeTruthy()
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Sí, actualizar' }))
    await Promise.resolve()
  })
}

describe('ActualizarDatosEnElLugar: el toque y lo que trajo', () => {
  it('el ícono dice cuándo fue la última y pide el toque antes de consultar', async () => {
    montar()
    fireEvent.click(screen.getByRole('button', { name: TITULO }))
    expect(await screen.findByText(/Consultar a apibara gasta cuota/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'No, volver' }))
    expect(consultar).not.toHaveBeenCalled()
  })

  it('sin conexión está apagado', () => {
    montar({ motivo: 'No hay conexión.' })
    expect(screen.getByRole('button', { name: TITULO }).hasAttribute('disabled')).toBe(true)
  })

  it('lo que escribió se avisa y se vuelve a leer', async () => {
    consultar.mockResolvedValueOnce(escrito(3))
    const alActualizar = montar()
    await confirmar()
    await waitFor(() => {
      expect(avisarExito).toHaveBeenCalledWith('Datos del vehículo actualizados.')
    })
    expect(alActualizar).toHaveBeenCalledTimes(1)
  })

  it('sin datos nuevos ofrece «Reintentar», que espera la versión que dejó la consulta', async () => {
    consultar.mockResolvedValue(escrito(0))
    const alActualizar = montar()
    await confirmar()
    await waitFor(() => {
      expect(avisar).toHaveBeenCalledTimes(1)
    })
    expect(consultar).toHaveBeenLastCalledWith('v1')
    // La base movió la versión aunque no cambió ningún dato: también se vuelve a leer.
    expect(alActualizar).toHaveBeenCalledTimes(1)
    const [texto, accion] = avisar.mock.lastCall as [
      string,
      { etiqueta: string; alHacer: () => void },
    ]
    expect(texto).toBe('La consulta no trajo datos nuevos.')
    expect(accion.etiqueta).toBe('Reintentar')
    await act(async () => {
      accion.alHacer()
      await Promise.resolve()
    })
    expect(consultar).toHaveBeenLastCalledWith('v2')
  })
})

describe('ActualizarDatosEnElLugar: los fallos', () => {
  it('la cuota agotada manda a Integraciones a quien puede y a quién pedírselo al resto', async () => {
    consultar.mockResolvedValue(fallo({}))
    montar()
    await confirmar()
    await waitFor(() => {
      expect(avisarError).toHaveBeenCalledTimes(1)
    })
    expect(avisarError.mock.lastCall?.[1]).toEqual({
      alReintentar: undefined,
      acciones: {
        acciones: [
          {
            tipo: 'ir',
            etiqueta: 'Ir a Integraciones',
            ruta: expect.stringContaining('integraciones'),
          },
        ],
        pedido: null,
      },
    })
    cleanup()
    montar({ datos: { puedeConfigurar: false } })
    await confirmar()
    await waitFor(() => {
      expect(avisarError).toHaveBeenCalledTimes(2)
    })
    expect(avisarError.mock.lastCall?.[1].acciones.acciones).toEqual([])
    expect(avisarError.mock.lastCall?.[1].acciones.pedido).toMatch(/Pídele/)
  })

  it('un fallo del momento ofrece «Reintentar»; un conflicto vuelve a leer', async () => {
    consultar.mockResolvedValueOnce(fallo({ reintentable: true, revisarIntegracion: false }))
    const alActualizar = montar()
    await confirmar()
    await waitFor(() => {
      expect(avisarError.mock.lastCall?.[1].alReintentar).toBeTypeOf('function')
    })
    expect(alActualizar).not.toHaveBeenCalled()
    const conflicto = { codigo: 'conflicto' as const, mensaje: 'Ana cambió este vehículo.' }
    consultar.mockResolvedValueOnce(
      fallo({ reintentable: true, revisarIntegracion: false, conflicto: true, error: conflicto }),
    )
    await confirmar()
    await waitFor(() => {
      expect(alActualizar).toHaveBeenCalledTimes(1)
    })
    expect(avisarError).toHaveBeenLastCalledWith(conflicto, {
      alReintentar: undefined,
      acciones: undefined,
    })
  })
})
