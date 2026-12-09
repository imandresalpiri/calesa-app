import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { EtapaGuardada } from '../../../entities/embudo'
import type { FilaDeLead } from '../../../entities/listado'
import type { PistaDeLaTarjeta } from '../../../entities/pista-de-etapas'
import type { DatosDeTarjeta } from '../../../entities/tarjeta-de-lead'

const ejecutar = vi.fn()
const leerTarjeta = vi.fn()
const avisarConDeshacer = vi.fn()
const avisarError = vi.fn()
vi.mock('next-safe-action/hooks', () => ({ useAction: () => ({ executeAsync: ejecutar }) }))
vi.mock('../../oportunidades/actions/mover-oportunidad', () => ({ moverOportunidad: {} }))
vi.mock('../../../composicion.client', () => ({ leerTarjetaDelLead: leerTarjeta }))
vi.mock('@/shared/ui/toasts', () => ({ avisarConDeshacer, avisarError }))

const { usePistasDeLaPagina } = await import('./use-pistas-de-la-pagina')

const etapa = (n: number): EtapaGuardada => ({
  id: `00000000-0000-4000-8000-00000000000${String(n)}`,
  nombre: `Etapa ${String(n)}`,
  color: 'gris',
  esInicial: n === 1,
  esGanada: false,
  esPerdida: false,
})
const etapas = [etapa(1), etapa(2), etapa(3)]

const pista: PistaDeLaTarjeta = {
  id: 'o1',
  titulo: 'Hilux',
  embudoId: 'm1',
  embudoNombre: 'Ventas',
  etapaId: etapa(1).id,
  etapaNombre: 'Etapa 1',
}
const tarjeta = (p: PistaDeLaTarjeta | null, embudos = 1): DatosDeTarjeta => ({
  oportunidadesAbiertas: 1,
  duenoNombre: 'Ana',
  pista: p,
  embudosConAbierta: embudos,
})
const fila = (t: DatosDeTarjeta | null): FilaDeLead =>
  ({ id: 'l1', tarjeta: t }) as unknown as FilaDeLead

const bien = () => ({ data: { ok: true, data: { oportunidad: {} } } })
const enEtapa = (n: number) =>
  tarjeta({ ...pista, etapaId: etapa(n).id, etapaNombre: `Etapa ${String(n)}` })

function montar(filas = [fila(tarjeta(pista))]) {
  return renderHook(({ f }) => usePistasDeLaPagina(f), { initialProps: { f: filas } })
}

async function mover(hook: ReturnType<typeof montar>, hasta = etapa(2)) {
  const lead = fila(tarjeta(pista))
  let movida = false
  await act(async () => {
    movida = await hook.result.current.moverA({ lead, pista, etapa: hasta, motivo: null, etapas })
  })
  return movida
}

beforeEach(() => {
  ejecutar.mockReset()
  leerTarjeta.mockReset()
  avisarConDeshacer.mockReset()
  avisarError.mockReset()
  leerTarjeta.mockResolvedValue({ ok: true, data: null })
})

describe('usePistasDeLaPagina: mover', () => {
  it('el cambio se ve al instante, con la etapa que se tenía como esperada, y se pone lo que se relee', async () => {
    let resolver: (v: unknown) => void = () => undefined
    ejecutar.mockReturnValueOnce(new Promise((r) => (resolver = r)))
    leerTarjeta.mockResolvedValueOnce({ ok: true, data: enEtapa(2) })
    const hook = montar()
    const lead = fila(tarjeta(pista))
    let enVuelo: Promise<boolean> = Promise.resolve(false)
    act(() => {
      enVuelo = hook.result.current.moverA({ lead, pista, etapa: etapa(2), motivo: null, etapas })
    })
    expect(hook.result.current.datosDe(lead)?.pista?.etapaId).toBe(etapa(2).id)
    expect(hook.result.current.ocupada).toBe('o1')
    expect(ejecutar).toHaveBeenCalledWith({
      id: 'o1',
      etapaEsperada: etapa(1).id,
      etapa: etapa(2).id,
      motivoPerdida: null,
    })
    await act(async () => {
      resolver(bien())
      await enVuelo
    })
    expect(hook.result.current.ocupada).toBeNull()
    expect(leerTarjeta).toHaveBeenCalledWith('l1')
    expect(hook.result.current.datosDe(lead)?.pista?.etapaNombre).toBe('Etapa 2')
    expect(hook.result.current.anuncio).toBe('«Hilux» pasó a «Etapa 2».')
  })

  it('un error vuelve atrás y avisa, sin releer', async () => {
    ejecutar.mockResolvedValueOnce({
      data: { ok: false, error: { codigo: 'permiso', mensaje: 'No.' } },
    })
    const hook = montar()
    expect(await mover(hook)).toBe(false)
    expect(hook.result.current.datosDe(fila(tarjeta(pista)))?.pista?.etapaId).toBe(etapa(1).id)
    expect(avisarError).toHaveBeenCalledWith({ codigo: 'permiso', mensaje: 'No.' }, {})
    expect(leerTarjeta).not.toHaveBeenCalled()
    expect(avisarConDeshacer).not.toHaveBeenCalled()
  })

  it('un PT409 vuelve atrás, avisa y relee la tarjeta', async () => {
    const conflicto = { codigo: 'conflicto', mensaje: 'Esta oportunidad ya está en «Etapa 3».' }
    ejecutar.mockResolvedValueOnce({ data: { ok: false, error: conflicto } })
    leerTarjeta.mockResolvedValueOnce({ ok: true, data: enEtapa(3) })
    const hook = montar()
    expect(await mover(hook)).toBe(false)
    expect(avisarError).toHaveBeenCalledWith(conflicto, {})
    expect(leerTarjeta).toHaveBeenCalledWith('l1')
    expect(hook.result.current.datosDe(fila(null))?.pista?.etapaNombre).toBe('Etapa 3')
  })

  it('sin red vuelve atrás y avisa', async () => {
    ejecutar.mockRejectedValueOnce(new Error('sin red'))
    const hook = montar()
    expect(await mover(hook)).toBe(false)
    expect(hook.result.current.datosDe(fila(null))?.pista?.etapaId).toBe(etapa(1).id)
    expect(avisarError).toHaveBeenCalledWith(
      { codigo: 'inesperado', mensaje: 'No pudimos llegar al servidor.' },
      {},
    )
  })

  it('«Deshacer» la lleva de vuelta con la etapa nueva como esperada', async () => {
    ejecutar.mockResolvedValue(bien())
    const hook = montar()
    await mover(hook)
    const [texto, deshacer] = avisarConDeshacer.mock.calls[0] as [string, () => void]
    expect(texto).toBe('«Hilux» pasó a «Etapa 2».')
    await act(async () => {
      deshacer()
      await Promise.resolve()
    })
    expect(ejecutar).toHaveBeenLastCalledWith({
      id: 'o1',
      etapaEsperada: etapa(2).id,
      etapa: etapa(1).id,
      motivoPerdida: null,
    })
  })
})

describe('usePistasDeLaPagina: lo que se relee', () => {
  it('una relectura vieja que llega tarde se descarta', async () => {
    let vieja: (v: unknown) => void = () => undefined
    leerTarjeta
      .mockReturnValueOnce(new Promise((r) => (vieja = r)))
      .mockResolvedValueOnce({ ok: true, data: enEtapa(3) })
    const hook = montar()
    let primera: Promise<void> = Promise.resolve()
    act(() => {
      primera = hook.result.current.releer('l1')
    })
    await act(async () => {
      await hook.result.current.releer('l1')
    })
    await act(async () => {
      vieja({ ok: true, data: enEtapa(2) })
      await primera
    })
    expect(hook.result.current.datosDe(fila(null))?.pista?.etapaNombre).toBe('Etapa 3')
  })

  it('una página nueva del servidor vuelve a sembrar lo local', async () => {
    leerTarjeta.mockResolvedValueOnce({ ok: true, data: enEtapa(3) })
    const hook = montar()
    await act(async () => {
      await hook.result.current.releer('l1')
    })
    expect(hook.result.current.datosDe(fila(null))?.pista?.etapaNombre).toBe('Etapa 3')
    const nueva = fila(enEtapa(2))
    hook.rerender({ f: [nueva] })
    expect(hook.result.current.datosDe(nueva)?.pista?.etapaNombre).toBe('Etapa 2')
  })
})
