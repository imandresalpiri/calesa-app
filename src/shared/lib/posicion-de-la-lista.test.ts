import { describe, expect, it } from 'vitest'
import { cambioElCursor, claveDeLaLista } from './posicion-de-la-lista'

describe('claveDeLaLista', () => {
  it('quita lo que escriben los paneles y conserva los filtros', () => {
    const parametros = new URLSearchParams(
      'estado=nuevo&panel=filtros&eliminar=1&pestana=notas&documento=x&q=ana',
    )
    expect(claveDeLaLista('/leads', parametros)).toBe('/leads?estado=nuevo&q=ana')
  })

  it('sin consulta, es la ruta', () => {
    expect(claveDeLaLista('/leads', new URLSearchParams('panel=filtros'))).toBe('/leads')
  })

  it('el resumen abierto y el cursor cuentan: son otra lista o la misma con su resumen', () => {
    expect(claveDeLaLista('/cotizaciones', new URLSearchParams('cotizacion=1&cursor=abc'))).toBe(
      '/cotizaciones?cotizacion=1&cursor=abc',
    )
  })
})

describe('cambioElCursor', () => {
  it('detecta otro cursor, uno nuevo y uno que se fue', () => {
    expect(cambioElCursor(new URLSearchParams(''), new URLSearchParams('cursor=a'))).toBe(true)
    expect(cambioElCursor(new URLSearchParams('cursor=a'), new URLSearchParams('cursor=b'))).toBe(
      true,
    )
    expect(cambioElCursor(new URLSearchParams('cursor=a'), new URLSearchParams(''))).toBe(true)
  })

  it('un filtro o un panel sin cambiar el cursor no lo es', () => {
    expect(
      cambioElCursor(new URLSearchParams('cursor=a'), new URLSearchParams('cursor=a&cotizacion=1')),
    ).toBe(false)
    expect(cambioElCursor(new URLSearchParams('q=ana'), new URLSearchParams('q=anab'))).toBe(false)
  })
})
