import { describe, expect, it } from 'vitest'
import type { ClavePermiso, Permisos } from '@/shared/lib/permisos'
import { dondePuedeDestrabar } from './donde-puede-destrabar'

const con = (...concesiones: [ClavePermiso, string | null][]): Permisos =>
  concesiones.map(([clave, origenId]) => ({ clave, origenId, alcance: 'todos' }))

describe('dondePuedeDestrabar', () => {
  it('«Usa repuestos» sólo donde también se abre la pestaña Fases', () => {
    expect(dondePuedeDestrabar(con(['origenes.gestionar', null])).usaRepuestos).toEqual([])
    expect(
      dondePuedeDestrabar(
        con(
          ['origenes.gestionar', null],
          ['flujos.configurar', 'a'],
          ['logistica.catalogos.gestionar', 'b'],
        ),
      ).usaRepuestos,
    ).toEqual(['a', 'b'])
    expect(
      dondePuedeDestrabar(con(['origenes.gestionar', null], ['flujos.configurar', null]))
        .usaRepuestos,
    ).toBe('todos')
    expect(dondePuedeDestrabar(con(['flujos.configurar', null])).usaRepuestos).toEqual([])
  })

  it('el flujo, donde se configura', () => {
    expect(dondePuedeDestrabar(con(['flujos.configurar', 'a'])).flujo).toEqual(['a'])
    expect(dondePuedeDestrabar(con(['repuestos.configurar', null])).flujo).toEqual([])
  })
})
