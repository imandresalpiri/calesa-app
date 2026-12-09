import { describe, expect, it } from 'vitest'
import type { Permisos } from '@/shared/lib/permisos'
import {
  estadoDeUnaGuardada,
  estadoDeUnaNueva,
  motivoDelBotonDeMarcar,
  TEXTOS_DEL_ESTADO,
} from './estado'

const ORIGEN = '11111111-1111-4111-8111-111111111111'
const OTRO_ORIGEN = '22222222-2222-4222-8222-222222222222'
const VEHICULO = '33333333-3333-4333-8333-333333333333'
const LEAD = '44444444-4444-4444-8444-444444444444'

const con = (origenId: string | null): Permisos =>
  [{ clave: 'cotizaciones.final.gestionar', origenId, alcance: 'todos' as const }] as Permisos

const preventa = {
  clase: 'preventa' as const,
  origenId: ORIGEN,
  vehiculoId: VEHICULO,
  leadId: LEAD,
}

const cumplidos = (estado: ReturnType<typeof estadoDeUnaNueva>) =>
  estado.clase === 'preventa' ? estado.requisitos.map((r) => [r.clave, r.cumplido]) : null

describe('estadoDeUnaNueva', () => {
  it('una preventa con lo que tiene y lo que le falta, sin botón', () => {
    const estado = estadoDeUnaNueva(
      { origenId: ORIGEN, vehiculo: true, cliente: false },
      con(OTRO_ORIGEN),
    )
    expect(cumplidos(estado)).toEqual([
      ['vehiculo', true],
      ['cliente', false],
      ['permiso', false],
    ])
    expect(estado).toMatchObject({ clase: 'preventa', boton: null })
  })
})

describe('estadoDeUnaGuardada', () => {
  it('una preventa completa y con la clave de su origen: «Marcar final…» encendido', () => {
    const estado = estadoDeUnaGuardada(preventa, con(ORIGEN), true, null)
    expect(estado).toMatchObject({ clase: 'preventa', boton: { motivo: null } })
    expect(cumplidos(estado)?.every(([, listo]) => listo)).toBe(true)
  })

  it('sin la clave no hay botón; sin cliente está apagado con su motivo', () => {
    expect(estadoDeUnaGuardada(preventa, con(OTRO_ORIGEN), true, null)).toMatchObject({
      boton: null,
    })
    expect(estadoDeUnaGuardada({ ...preventa, leadId: null }, con(null), true, null)).toMatchObject(
      { boton: { motivo: 'Para marcarla final, elige el cliente y guarda.' } },
    )
  })

  it('una final lleva su marca, si se ve', () => {
    const marca = { por: 'Dora', el: '2026-12-08T15:00:00Z' }
    expect(estadoDeUnaGuardada({ ...preventa, clase: 'final' }, con(null), true, marca)).toEqual({
      clase: 'final',
      marca,
    })
  })
})

describe('motivoDelBotonDeMarcar', () => {
  it('lo que falta va antes que los cambios sin guardar', () => {
    expect(motivoDelBotonDeMarcar(null, false)).toBeNull()
    expect(motivoDelBotonDeMarcar(null, true)).toBe(TEXTOS_DEL_ESTADO.conCambios)
    expect(motivoDelBotonDeMarcar('Falta algo.', true)).toBe('Falta algo.')
  })
})
