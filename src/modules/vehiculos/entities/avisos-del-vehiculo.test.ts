import { describe, expect, it } from 'vitest'
import {
  accionesDelAviso,
  accionesDelAvisoDeSubasta,
  botonDeLosAvisos,
  ordenarLosAvisos,
  type AvisoDelVehiculo,
} from './avisos-del-vehiculo'
import type { DatosDelAviso } from './subasta-cerrada'

const DATOS: DatosDelAviso = {
  vehiculoId: '00000000-0000-4000-8000-000000000001',
  origenId: '00000000-0000-4000-8000-0000000000aa',
  nombreDelOrigen: 'Subasta',
  situacion: 'sin_resolver',
  cierre: null,
  estadoDelPatio: null,
  actualizadoEn: '2026-11-10T19:00:00.000Z',
  entrada: '58540656',
  puedeRefrescar: true,
  puedeConfigurar: true,
  puedeResolver: true,
}

const SUBASTA: AvisoDelVehiculo = { tipo: 'subasta_cerrada', datos: DATOS }
const NO_SE_PUEDE_USAR: AvisoDelVehiculo = { tipo: 'no_se_puede_usar' }

// docs/GLOSARIO.md › «Avisos del vehículo».
describe('Los avisos del vehículo', () => {
  it('van del de más peso al de menos: primero el que no se puede usar', () => {
    expect(ordenarLosAvisos([SUBASTA, NO_SE_PUEDE_USAR]).map((a) => a.tipo)).toEqual([
      'no_se_puede_usar',
      'subasta_cerrada',
    ])
  })

  it('el botón nombra el aviso de más peso en su tono, cuenta los que son varios y sin avisos no está', () => {
    expect(botonDeLosAvisos([SUBASTA], false)).toEqual({ texto: 'Subasta cerrada', tono: 'aviso' })
    expect(botonDeLosAvisos([NO_SE_PUEDE_USAR], false)).toEqual({
      texto: 'No se puede usar',
      tono: 'peligro',
    })
    expect(botonDeLosAvisos([SUBASTA, NO_SE_PUEDE_USAR], false)).toEqual({
      texto: 'No se puede usar (2)',
      tono: 'peligro',
    })
    expect(botonDeLosAvisos([], false)).toBeNull()
  })

  it('tras «Cotizar igual» el botón queda neutro y dice cuántos hay', () => {
    expect(botonDeLosAvisos([SUBASTA], true)).toEqual({ texto: 'Avisos: 1', tono: 'neutro' })
    expect(botonDeLosAvisos([SUBASTA, NO_SE_PUEDE_USAR], true)).toEqual({
      texto: 'Avisos: 2',
      tono: 'neutro',
    })
    expect(botonDeLosAvisos([], true)).toBeNull()
  })

  it('en una subasta sin resolver la principal es refrescar y resolverla y elegir otro van al «⋯»', () => {
    expect(accionesDelAvisoDeSubasta(DATOS)).toEqual({
      principal: 'refrescar',
      secundarias: ['la_ganamos', 'no_la_ganamos', 'elegir_otro'],
    })
  })

  it('sin poder refrescar la principal es «La ganamos»; sin poder resolver tampoco, elegir otro', () => {
    expect(accionesDelAvisoDeSubasta({ ...DATOS, puedeRefrescar: false })).toEqual({
      principal: 'la_ganamos',
      secundarias: ['no_la_ganamos', 'elegir_otro'],
    })
    expect(
      accionesDelAvisoDeSubasta({ ...DATOS, puedeRefrescar: false, puedeResolver: false }),
    ).toEqual({ principal: 'elegir_otro', secundarias: [] })
    expect(accionesDelAvisoDeSubasta({ ...DATOS, puedeResolver: false })).toEqual({
      principal: 'refrescar',
      secundarias: ['elegir_otro'],
    })
  })

  it('una subasta ya resuelta o que la base todavía no pasó a «Sin resolver» no se resuelve desde el aviso', () => {
    for (const situacion of ['no_ganada', 'en_subasta'] as const) {
      expect(accionesDelAvisoDeSubasta({ ...DATOS, situacion })).toEqual({
        principal: 'refrescar',
        secundarias: ['elegir_otro'],
      })
    }
  })

  it('un vehículo que no se puede usar sólo ofrece elegir otro', () => {
    expect(accionesDelAviso(NO_SE_PUEDE_USAR)).toEqual({
      principal: 'elegir_otro',
      secundarias: [],
    })
    expect(accionesDelAviso(SUBASTA).principal).toBe('refrescar')
  })
})
