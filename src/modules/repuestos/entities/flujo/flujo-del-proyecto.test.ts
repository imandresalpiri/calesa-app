import { describe, expect, it } from 'vitest'
import type { ClavePermiso, Permisos } from '@/shared/lib/permisos'
import type { FlujoDeRepuestos } from '../nucleo/flujo'
import {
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
    expect(flujosVisiblesDesde([fila, sin])).toEqual([
      { ...COPART, tieneAbiertos: false },
      { ...SIN, tieneAbiertos: false },
    ])
    expect(flujosVisiblesDesde([{ ...fila, flujo_id: 'x' }])).toBeNull()
  })

  it('el flujo de un proyecto, también el de «Sin vehículo»; sin fila, ninguno', () => {
    const origen = { id: guid(104), nombre: 'Japón', color: '#2563eb', usa_repuestos: false }
    expect(flujoDeUnProyectoDesde({ flujo: { id: guid(4), origen } })).toEqual(APAGADO)
    expect(flujoDeUnProyectoDesde({ flujo: { id: guid(3), origen: null } })).toEqual(SIN)
    expect(flujoDeUnProyectoDesde(null)).toBeNull()
  })
})
