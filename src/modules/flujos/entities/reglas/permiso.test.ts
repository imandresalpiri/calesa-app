import { describe, expect, it } from 'vitest'
import type { Permisos } from '@/shared/lib/permisos'
import { MOTIVO_SIN_PERMISO_DE_REGLAS, motivoSinPermisoDeReglas } from './permiso'

const tiene = (...claves: string[]) =>
  claves.map((clave) => ({ clave, origenId: null })) as unknown as Permisos

describe('motivoSinPermisoDeReglas', () => {
  it('los de un origen piden flujos.configurar; el de los proyectos sin vehículo, repuestos.configurar', () => {
    expect(motivoSinPermisoDeReglas(tiene('flujos.configurar'), 'vehiculos', null)).toBeNull()
    expect(motivoSinPermisoDeReglas(tiene('repuestos.configurar'), 'vehiculos', null)).toBe(
      MOTIVO_SIN_PERMISO_DE_REGLAS,
    )
    expect(motivoSinPermisoDeReglas(tiene('repuestos.configurar'), 'repuestos', null)).toBeNull()
    expect(motivoSinPermisoDeReglas(tiene('flujos.configurar'), 'repuestos', null)).toBe(
      MOTIVO_SIN_PERMISO_DE_REGLAS,
    )
    const origen = '00000000-0000-4000-8000-000000000001'
    expect(motivoSinPermisoDeReglas(tiene('flujos.configurar'), 'repuestos', origen)).toBeNull()
    expect(motivoSinPermisoDeReglas(tiene('repuestos.configurar'), 'repuestos', origen)).toBe(
      MOTIVO_SIN_PERMISO_DE_REGLAS,
    )
  })

  it('sin saber el flujo, cualquiera de las dos; sin ninguna, el motivo', () => {
    expect(motivoSinPermisoDeReglas(tiene('repuestos.configurar'), null, null)).toBeNull()
    expect(motivoSinPermisoDeReglas(tiene('logistica.catalogos.gestionar'), null, null)).toBe(
      MOTIVO_SIN_PERMISO_DE_REGLAS,
    )
  })
})
