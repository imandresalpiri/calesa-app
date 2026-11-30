import { describe, expect, it } from 'vitest'
import { accionRapidaEfectiva, CLAVES_DE_NUEVO, esClaveDeNuevo } from './claves-de-nuevo'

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

describe('accionRapidaEfectiva', () => {
  it('la guardada si todavía es una de las opciones; si no, la primera', () => {
    expect(accionRapidaEfectiva(['lead', 'cotizacion'], 'cotizacion')).toBe('cotizacion')
    expect(accionRapidaEfectiva(['cotizacion', 'tarea'], 'lead')).toBe('cotizacion')
    expect(accionRapidaEfectiva(['lead', 'cotizacion'], null)).toBe('lead')
  })

  it('sin opciones, nulo', () => {
    expect(accionRapidaEfectiva([], 'lead')).toBeNull()
  })
})
