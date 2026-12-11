import { describe, expect, it } from 'vitest'
import { esquemaGuardarTransporteDelItem } from './transporte-del-item'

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
