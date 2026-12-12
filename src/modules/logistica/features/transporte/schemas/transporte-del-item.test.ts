import { describe, expect, it } from 'vitest'
import { esquemaGuardarTransporteDelItem, esquemaSeguirAlVehiculo } from './transporte-del-item'

const ID = '7f9c1d2e-3a4b-4c5d-8e6f-0123456789ab'
const pedido = (cambios: Record<string, unknown>) => ({
  repuestoId: ID,
  actualizadoEnEsperado: null,
  embarqueEsperado: null,
  contenedorEsperado: null,
  cambios,
})

describe('esquemaGuardarTransporteDelItem', () => {
  it('acepta el contenedor, las fechas y las notas; null vacía', () => {
    expect(
      esquemaGuardarTransporteDelItem.safeParse(
        pedido({ contenedor: 'MRSU7841253', zarpe_el: '2026-11-10', eta_el: '2026-12-20' }),
      ).success,
    ).toBe(true)
    expect(
      esquemaGuardarTransporteDelItem.safeParse(pedido({ arribo_el: null, notas: null })).success,
    ).toBe(true)
  })

  it('sin nada que guardar, con naviera, puertos o booking, o con una fecha de otra forma no pasa', () => {
    expect(esquemaGuardarTransporteDelItem.safeParse(pedido({})).success).toBe(false)
    expect(esquemaGuardarTransporteDelItem.safeParse(pedido({ naviera_id: ID })).success).toBe(
      false,
    )
    expect(esquemaGuardarTransporteDelItem.safeParse(pedido({ booking: 'BK1' })).success).toBe(
      false,
    )
    expect(
      esquemaGuardarTransporteDelItem.safeParse(pedido({ eta_el: '20/12/2026' })).success,
    ).toBe(false)
  })

  it('el ítem es un guid', () => {
    expect(
      esquemaGuardarTransporteDelItem.safeParse({ ...pedido({ notas: 'x' }), repuestoId: 'x' })
        .success,
    ).toBe(false)
  })
})

describe('esquemaSeguirAlVehiculo', () => {
  it('pide el ítem, si sigue y la versión leída (nula crea)', () => {
    expect(
      esquemaSeguirAlVehiculo.safeParse({
        repuestoId: ID,
        sigue: true,
        actualizadoEnEsperado: null,
      }).success,
    ).toBe(true)
    expect(
      esquemaSeguirAlVehiculo.safeParse({
        repuestoId: ID,
        sigue: false,
        actualizadoEnEsperado: '2026-12-11T15:00:00+00:00',
      }).success,
    ).toBe(true)
  })

  it('sin decir si sigue, con una versión vacía o con otro id no pasa', () => {
    expect(
      esquemaSeguirAlVehiculo.safeParse({ repuestoId: ID, actualizadoEnEsperado: null }).success,
    ).toBe(false)
    expect(
      esquemaSeguirAlVehiculo.safeParse({ repuestoId: ID, sigue: true, actualizadoEnEsperado: '' })
        .success,
    ).toBe(false)
    expect(
      esquemaSeguirAlVehiculo.safeParse({
        repuestoId: 'x',
        sigue: true,
        actualizadoEnEsperado: null,
      }).success,
    ).toBe(false)
  })
})
