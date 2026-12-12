import { describe, expect, it } from 'vitest'
import { proveedoresDesde } from './proveedores'

const A = '11111111-1111-4111-8111-111111111111'
const B = '22222222-2222-4222-8222-222222222222'

describe('proveedoresDesde', () => {
  it('por ítem, su proveedor; sin compra o sin proveedor, nulo', () => {
    expect(
      proveedoresDesde([
        { item_id: A, proveedor: 'Cartronic' },
        { item_id: B, proveedor: null },
      ]),
    ).toEqual({ [A]: 'Cartronic', [B]: null })
  })

  it('un proveedor en blanco es nulo y se recorta el que tiene espacios', () => {
    expect(
      proveedoresDesde([
        { item_id: A, proveedor: '  ' },
        { item_id: B, proveedor: ' Arica ' },
      ]),
    ).toEqual({ [A]: null, [B]: 'Arica' })
  })

  it('vacío es un registro vacío; otra forma es nulo', () => {
    expect(proveedoresDesde([])).toEqual({})
    expect(proveedoresDesde([{ item_id: 'x', proveedor: 'Arica' }])).toBeNull()
    expect(proveedoresDesde(null)).toBeNull()
  })
})
