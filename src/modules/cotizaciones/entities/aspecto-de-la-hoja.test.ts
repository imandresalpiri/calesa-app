import { describe, expect, it } from 'vitest'
import {
  aspectoDeCabecera,
  aspectoDeItem,
  aspectoDeItemConAncho,
  aspectoDeSeccion,
  alineacionDeLaPieza,
  alineacionDeLaSeccion,
  repartoDeLaSeccion,
} from './aspecto-de-la-hoja'

describe('el aspecto de la hoja', () => {
  it('sin aspecto no escribe ninguna clave', () => {
    expect(aspectoDeItem({})).toStrictEqual({})
    expect(aspectoDeItemConAncho({})).toStrictEqual({})
    expect(aspectoDeSeccion({})).toStrictEqual({})
    expect(aspectoDeCabecera({})).toStrictEqual({})
  })

  it('copia sólo las claves de su pieza que vinieron, sin `undefined`', () => {
    const crudo = { ancho: 8, alto: 2, letra: 'grande', enfasis: undefined, nodo: 'x' } as const
    expect(aspectoDeItemConAncho(crudo)).toStrictEqual({ ancho: 8, alto: 2, letra: 'grande' })
    // La celda lleva su ancho aparte (obligatorio): el aspecto del ítem no lo copia.
    expect(aspectoDeItem(crudo)).toStrictEqual({ alto: 2, letra: 'grande' })
  })

  it('la sección y la cabecera, con todo su aspecto', () => {
    const seccion = {
      id: 'base',
      ancho: 6,
      alto: 3,
      relleno: 'chico',
      separacion: 'grande',
      densidad: 'compacta',
      letra: 'chica',
      enfasis: 'fuerte',
      tono: 'compra',
      alineacion: 'abajo',
    } as const
    const { id: _id, ...aspecto } = seccion
    expect(aspectoDeSeccion(seccion)).toStrictEqual(aspecto)
    expect(
      aspectoDeCabecera({ tono: 'aduana', relleno: 'grande', letra: 'normal', enfasis: 'normal' }),
    ).toStrictEqual({ tono: 'aduana', relleno: 'grande', letra: 'normal', enfasis: 'normal' })
  })

  it('la alineación de la sección: sin la clave, arriba, y no se escribe', () => {
    expect(alineacionDeLaSeccion({})).toBe('arriba')
    expect(alineacionDeLaSeccion({ alineacion: 'abajo' })).toBe('abajo')
    expect(aspectoDeSeccion({ alineacion: undefined, tono: 'compra' })).toStrictEqual({
      tono: 'compra',
    })
  })

  it('la alineación de la pieza: la suya o, sin la clave, la de su sección', () => {
    const arriba = { presentacion: 'principal' } as const
    const abajo = { presentacion: 'principal', alineacion: 'abajo' } as const
    expect(alineacionDeLaPieza({}, arriba)).toBe('arriba')
    expect(alineacionDeLaPieza({}, abajo)).toBe('abajo')
    expect(alineacionDeLaPieza({ alineacion: 'arriba' }, abajo)).toBe('arriba')
    expect(alineacionDeLaPieza({ alineacion: 'abajo' }, arriba)).toBe('abajo')
    // En «Más opciones» vale la de la sección.
    expect(alineacionDeLaPieza({ alineacion: 'abajo' }, { presentacion: 'avanzado' })).toBe(
      'arriba',
    )
    expect(aspectoDeItem({ alineacion: 'abajo' })).toStrictEqual({ alineacion: 'abajo' })
    expect(aspectoDeItem({ alineacion: undefined })).toStrictEqual({})
  })

  it('el reparto: un solo lado aunque lo digan distinto; dos grupos sólo en una principal con los dos', () => {
    const principal = { presentacion: 'principal' } as const
    expect(repartoDeLaSeccion(principal, [])).toBe('arriba')
    expect(repartoDeLaSeccion({ ...principal, alineacion: 'abajo' }, [])).toBe('abajo')
    expect(repartoDeLaSeccion(principal, [{}, { alineacion: 'arriba' }])).toBe('arriba')
    // Todas abajo una por una es lo mismo que la sección abajo; y al revés.
    expect(repartoDeLaSeccion(principal, [{ alineacion: 'abajo' }])).toBe('abajo')
    expect(
      repartoDeLaSeccion({ ...principal, alineacion: 'abajo' }, [{ alineacion: 'arriba' }]),
    ).toBe('arriba')
    expect(repartoDeLaSeccion(principal, [{}, { alineacion: 'abajo' }])).toBe('dos_grupos')
    expect(
      repartoDeLaSeccion({ ...principal, alineacion: 'abajo' }, [{}, { alineacion: 'arriba' }]),
    ).toBe('dos_grupos')
    expect(repartoDeLaSeccion({ presentacion: 'avanzado' }, [{}, { alineacion: 'abajo' }])).toBe(
      'arriba',
    )
  })
})
