import { describe, expect, it } from 'vitest'
import { esVistaDeCompartir } from './vista-de-compartir'

describe('esVistaDeCompartir', () => {
  it('admite sólo imagen, texto y pdf', () => {
    expect(esVistaDeCompartir('imagen')).toBe(true)
    expect(esVistaDeCompartir('texto')).toBe(true)
    expect(esVistaDeCompartir('pdf')).toBe(true)
    expect(esVistaDeCompartir('PDF')).toBe(false)
    expect(esVistaDeCompartir('video')).toBe(false)
    expect(esVistaDeCompartir(null)).toBe(false)
    expect(esVistaDeCompartir(undefined)).toBe(false)
  })
})
