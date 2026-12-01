import { describe, expect, it } from 'vitest'
import { esquemaPreferencia, preferenciasDesde } from './preferencias'

// Las preferencias del campo que abre activo: la de «Nuevo lead» y la del alta de vehículo de cada origen.
describe('«leads.alta.campo_activo»', () => {
  const clave = 'leads.alta.campo_activo'

  it('se lee la clave de un campo; otra cosa es lo de la empresa (null)', () => {
    expect(preferenciasDesde({ [clave]: 'notas' }).campoActivoDelAlta).toBe('notas')
    expect(preferenciasDesde({ [clave]: 'telefono_principal' }).campoActivoDelAlta).toBe(
      'telefono_principal',
    )
    expect(preferenciasDesde({ [clave]: 'X Y' }).campoActivoDelAlta).toBeNull()
    expect(preferenciasDesde({ [clave]: 7 }).campoActivoDelAlta).toBeNull()
    expect(preferenciasDesde({}).campoActivoDelAlta).toBeNull()
  })

  it('se guarda la clave de un campo, o null para volver a lo de la empresa', () => {
    expect(esquemaPreferencia.safeParse({ clave, valor: 'notas' }).success).toBe(true)
    expect(esquemaPreferencia.safeParse({ clave, valor: null }).success).toBe(true)
    expect(esquemaPreferencia.safeParse({ clave, valor: 'Notas' }).success).toBe(false)
    expect(esquemaPreferencia.safeParse({ clave, valor: { clave: 'notas' } }).success).toBe(false)
  })
})

describe('«vehiculos.alta.campo_activo.<origen>»', () => {
  const origen = '0b8e2c1e-5a8f-4f37-9d2b-6c1f9a0e3d21'
  const otro = '7c4d9e2a-1b3f-4a5c-8d6e-9f0a1b2c3d4e'
  const clave = `vehiculos.alta.campo_activo.${origen}`

  it('se lee por origen la clave de un control; lo que no tiene forma se salta', () => {
    expect(
      preferenciasDesde({
        [clave]: 'vin',
        [`vehiculos.alta.campo_activo.${otro}`]: 'traer_de_la_subasta',
        'vehiculos.alta.campo_activo.manual': 'marca',
        [`vehiculos.alta.campo_activo.${otro.toUpperCase()}`]: 'marca',
      }).campoActivoDeVehiculos,
    ).toEqual({ [origen]: 'vin', [otro]: 'traer_de_la_subasta' })
    expect(preferenciasDesde({ [clave]: 'X Y' }).campoActivoDeVehiculos).toEqual({})
    expect(preferenciasDesde({ [clave]: 7 }).campoActivoDeVehiculos).toEqual({})
    expect(preferenciasDesde({}).campoActivoDeVehiculos).toEqual({})
  })

  it('se guarda la clave de un control por origen, o null para volver a lo del origen', () => {
    expect(esquemaPreferencia.safeParse({ clave, valor: 'marca' }).success).toBe(true)
    expect(esquemaPreferencia.safeParse({ clave, valor: null }).success).toBe(true)
    expect(esquemaPreferencia.safeParse({ clave, valor: 'Marca' }).success).toBe(false)
    expect(
      esquemaPreferencia.safeParse({ clave: 'vehiculos.alta.campo_activo.', valor: 'marca' })
        .success,
    ).toBe(false)
    expect(
      esquemaPreferencia.safeParse({ clave: 'vehiculos.alta.campo_activo.x', valor: 'marca' })
        .success,
    ).toBe(false)
  })

  it('una clave fija sigue con sus valores', () => {
    expect(esquemaPreferencia.safeParse({ clave: 'tema', valor: 'marca' }).success).toBe(false)
  })
})
