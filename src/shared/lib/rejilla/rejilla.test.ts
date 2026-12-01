import { describe, expect, it } from 'vitest'
import {
  ALTO_DE_UNA_FILA_VACIA,
  enOrdenDeLectura,
  pistasDeLasFilas,
  sePisan,
  ultimaFila,
} from './rejilla'

describe('la rejilla libre', () => {
  it('enOrdenDeLectura: por fila y columna, estable; sin una posición, la lista como vino', () => {
    const p = (id: string, columna: number, fila: number) => ({ id, posicion: { columna, fila } })
    const lista = [p('c', 1, 2), p('b', 7, 1), p('a', 1, 1), p('d', 1, 2)]
    expect(enOrdenDeLectura(lista, (x) => x.posicion).map((x) => x.id)).toEqual([
      'a',
      'b',
      'c',
      'd',
    ])
    const sinUna = [p('b', 7, 1), { id: 'x', posicion: undefined }, p('a', 1, 1)]
    expect(enOrdenDeLectura(sinUna, (x) => x.posicion).map((x) => x.id)).toEqual(['b', 'x', 'a'])
  })

  it('pistasDeLasFilas: auto lo ocupado, una fila vacía con su alto y las corridas largas con repeat()', () => {
    const pieza = (fila: number, alto = 1) => ({ posicion: { columna: 1, fila }, ancho: 6, alto })
    expect(pistasDeLasFilas([pieza(1), pieza(3)])).toBe(`auto ${ALTO_DE_UNA_FILA_VACIA} auto`)
    expect(pistasDeLasFilas([pieza(1, 4)], 1)).toBe(`repeat(4,auto) ${ALTO_DE_UNA_FILA_VACIA}`)
    expect(pistasDeLasFilas([])).toBe('')
    expect(ultimaFila([pieza(2, 3), pieza(1)])).toBe(4)
  })

  it('sePisan: comparten alguna celda; tocarse por el borde no es pisarse', () => {
    const pieza = (columna: number, fila: number, ancho: number, alto = 1) => ({
      posicion: { columna, fila },
      ancho,
      alto,
    })
    expect(sePisan(pieza(1, 1, 6), pieza(6, 1, 2))).toBe(true)
    expect(sePisan(pieza(1, 1, 6), pieza(7, 1, 6))).toBe(false)
    expect(sePisan(pieza(1, 1, 6, 2), pieza(3, 2, 2))).toBe(true)
    expect(sePisan(pieza(1, 1, 6, 2), pieza(1, 3, 12))).toBe(false)
  })
})
