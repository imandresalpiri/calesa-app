import { describe, expect, it } from 'vitest'
import { CLAVES_DE_NUEVO, esClaveDeNuevo } from './claves-de-nuevo'

describe('esClaveDeNuevo', () => {
  it('reconoce cada clave del catálogo', () => {
    for (const clave of CLAVES_DE_NUEVO) {
      expect(esClaveDeNuevo(clave)).toBe(true)
    }
  })

  it('rechaza lo que no es una clave', () => {
    expect(esClaveDeNuevo('Lead')).toBe(false)
    expect(esClaveDeNuevo('')).toBe(false)
    expect(esClaveDeNuevo(null)).toBe(false)
    expect(esClaveDeNuevo(3)).toBe(false)
  })
})
