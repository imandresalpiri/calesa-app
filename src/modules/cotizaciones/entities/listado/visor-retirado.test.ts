import { describe, expect, it } from 'vitest'
import { esVisorRetirado } from './visor-retirado'

const ID = '00000000-0000-4000-8000-000000000001'

describe('esVisorRetirado', () => {
  it('las claves del visor de la lista', () => {
    expect(esVisorRetirado(`imagen-de-la-lista-${ID}`)).toBe(true)
    expect(esVisorRetirado(`portada-de-la-lista-${ID}`)).toBe(true)
  })

  it('no las del resumen ni las de una ficha, ni ninguna', () => {
    expect(esVisorRetirado(`imagen-${ID}`)).toBe(false)
    expect(esVisorRetirado(`portada-${ID}`)).toBe(false)
    expect(esVisorRetirado(`imagen-de-la-ficha-${ID}`)).toBe(false)
    expect(esVisorRetirado(null)).toBe(false)
  })
})
