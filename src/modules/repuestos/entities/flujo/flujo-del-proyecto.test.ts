import { describe, expect, it } from 'vitest'
import type { ClavePermiso, Permisos } from '@/shared/lib/permisos'
import type { FlujoDeRepuestos } from '../nucleo/flujo'
import {
  claveDelFlujo,
  flujoDeLaCadena,
  flujoDeUnProyectoDesde,
  flujoDelProyecto,
  flujoPorConfigurar,
  flujosVisiblesDesde,
} from './flujo-del-proyecto'

const guid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const flujo = (n: number, nombre: string): FlujoDeRepuestos => ({
  flujoId: guid(n),
  origenId: guid(n + 100),
  nombre,
  color: '#2563eb',
  usaRepuestos: true,
})

const COPART = flujo(1, 'Copart')
const COREA = flujo(2, 'Corea')
const SIN: FlujoDeRepuestos = { ...flujo(3, 'Sin vehículo'), origenId: null, color: null }
const APAGADO: FlujoDeRepuestos = { ...flujo(4, 'Japón'), usaRepuestos: false }
const VISIBLES = [COPART, COREA, SIN]

describe('flujoDelProyecto', () => {
  it('el del origen de su vehículo; sin vehículo, «Sin vehículo»; de un origen que no está, ninguno', () => {
    expect(flujoDelProyecto(VISIBLES, COREA.origenId)).toBe(COREA)
    expect(flujoDelProyecto(VISIBLES, null)).toBe(SIN)
    expect(flujoDelProyecto(VISIBLES, APAGADO.origenId)).toBeNull()
  })
})

describe('flujoDeLaCadena', () => {
  const elegir = (
    origen: string | null | undefined,
    delProyecto: FlujoDeRepuestos | null = null,
    visibles: readonly FlujoDeRepuestos[] = VISIBLES,
  ) => flujoDeLaCadena({ visibles, delProyecto, origen })

  it('con `?proyecto=` manda el flujo de ese proyecto, aunque su origen ya no se ofrezca', () => {
    expect(elegir(COREA.origenId, APAGADO)).toBe(APAGADO)
  })

  it('con `?origen=`, el de ese origen o el de «Sin vehículo»', () => {
    expect(elegir(COREA.origenId)).toBe(COREA)
    expect(elegir('sin-vehiculo')).toBe(SIN)
  })

  it('sin él, ajeno, apagado sin abiertos o inválido: el primero que se ofrece', () => {
    for (const origen of [null, undefined, '', 'corea', APAGADO.origenId]) {
      expect(elegir(origen)).toBe(COPART)
    }
    expect(elegir(null, null, [SIN])).toBe(SIN)
    expect(elegir(null, null, [])).toBeNull()
  })

  it('la clave de cada flujo vuelve a elegirlo', () => {
    for (const cada of VISIBLES) expect(elegir(claveDelFlujo(cada))).toBe(cada)
  })
})

describe('flujoPorConfigurar', () => {
  const con = (clave: ClavePermiso, origenId: string | null): Permisos => [
    { clave, origenId, alcance: 'todos' },
  ]

  it('el de un origen pide `flujos.configurar` ahí y va a sus Fases', () => {
    expect(flujoPorConfigurar(con('flujos.configurar', COREA.origenId), COREA)).toEqual({
      frase: 'El flujo de repuestos de Corea',
      href: `/configuracion/origenes/${String(COREA.origenId)}/fases?flujo=repuestos`,
    })
    expect(flujoPorConfigurar(con('flujos.configurar', COPART.origenId), COREA).href).toBeNull()
    expect(flujoPorConfigurar(con('repuestos.configurar', null), COREA).href).toBeNull()
  })

  it('el de «Sin vehículo» pide `repuestos.configurar` y va a la configuración de repuestos', () => {
    expect(flujoPorConfigurar(con('repuestos.configurar', null), SIN)).toEqual({
      frase: 'El flujo de los proyectos sin vehículo',
      href: '/repuestos/configuracion/flujo',
    })
    expect(flujoPorConfigurar(con('flujos.configurar', null), SIN).href).toBeNull()
  })
})

describe('las filas de la base', () => {
  it('los flujos que se ofrecen, en su orden', () => {
    const fila = {
      flujo_id: guid(1),
      origen_id: guid(101),
      nombre: 'Copart',
      color: '#2563eb',
      usa_repuestos: true,
      tiene_abiertos: false,
    }
    const sin = { ...fila, flujo_id: guid(3), origen_id: null, nombre: 'Sin vehículo', color: null }
    expect(flujosVisiblesDesde([fila, sin])).toEqual([COPART, SIN])
    expect(flujosVisiblesDesde([{ ...fila, flujo_id: 'x' }])).toBeNull()
  })

  it('el flujo de un proyecto, también el de «Sin vehículo»; sin fila, ninguno', () => {
    const origen = { id: guid(104), nombre: 'Japón', color: '#2563eb', usa_repuestos: false }
    expect(flujoDeUnProyectoDesde({ flujo: { id: guid(4), origen } })).toEqual(APAGADO)
    expect(flujoDeUnProyectoDesde({ flujo: { id: guid(3), origen: null } })).toEqual(SIN)
    expect(flujoDeUnProyectoDesde(null)).toBeNull()
  })
})
