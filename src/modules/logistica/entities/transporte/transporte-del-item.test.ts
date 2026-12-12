import { describe, expect, it } from 'vitest'
import { contenedoresParaElItemDesde } from './transporte-del-item'

const ID = '7f9c1d2e-3a4b-4c5d-8e6f-0123456789ab'

describe('contenedoresParaElItemDesde', () => {
  it('lee los contenedores y si hay más', () => {
    expect(
      contenedoresParaElItemDesde({
        contenedores: [{ id: ID, numero: 'MRSU7841253' }],
        hay_mas: true,
      }),
    ).toEqual({ filas: [{ id: ID, numero: 'MRSU7841253' }], hayMas: true })
    expect(contenedoresParaElItemDesde({ contenedores: [], hay_mas: false })).toEqual({
      filas: [],
      hayMas: false,
    })
  })

  it('otra forma es nula', () => {
    expect(
      contenedoresParaElItemDesde({ contenedores: [{ id: 'x', numero: 'A' }], hay_mas: false }),
    ).toBeNull()
    expect(contenedoresParaElItemDesde({ contenedores: [] })).toBeNull()
    expect(contenedoresParaElItemDesde(null)).toBeNull()
  })
})
