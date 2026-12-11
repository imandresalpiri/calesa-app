import { describe, expect, it } from 'vitest'
import { esquemaGuardarVencimientoAp } from './vencimiento-ap'

const ID = '7f9c1d2e-3a4b-4c5d-8e6f-0123456789ab'
const VERSION = '2026-12-11T15:00:00.123456+00:00'

describe('esquemaGuardarVencimientoAp', () => {
  it('un día que existe o nulo, con la versión que se vio', () => {
    const pedido = { proyectoId: ID, actualizadoEn: VERSION }
    expect(
      esquemaGuardarVencimientoAp.safeParse({ ...pedido, apVenceEl: '2027-01-15' }).success,
    ).toBe(true)
    expect(esquemaGuardarVencimientoAp.safeParse({ ...pedido, apVenceEl: null }).success).toBe(true)
    expect(
      esquemaGuardarVencimientoAp.safeParse({ ...pedido, apVenceEl: '2027-02-30' }).success,
    ).toBe(false)
    expect(
      esquemaGuardarVencimientoAp.safeParse({ ...pedido, apVenceEl: '15/01/2027' }).success,
    ).toBe(false)
  })

  it('sin versión, con un id que no es guid o con otra clave no pasa', () => {
    expect(
      esquemaGuardarVencimientoAp.safeParse({ proyectoId: ID, apVenceEl: null, actualizadoEn: '' })
        .success,
    ).toBe(false)
    expect(
      esquemaGuardarVencimientoAp.safeParse({
        proyectoId: 'x',
        apVenceEl: null,
        actualizadoEn: VERSION,
      }).success,
    ).toBe(false)
    expect(
      esquemaGuardarVencimientoAp.safeParse({
        proyectoId: ID,
        apVenceEl: null,
        actualizadoEn: VERSION,
        cerradoEn: null,
      }).success,
    ).toBe(false)
  })
})
