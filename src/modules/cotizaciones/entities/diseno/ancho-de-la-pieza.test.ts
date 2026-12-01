import { describe, expect, it } from 'vitest'
import { celda } from './diseno-de-prueba.soporte'
import { acotarColumnas, columnasDe, textoDeLasColumnas } from './ancho-de-la-pieza'

describe('el ancho de una pieza', () => {
  it('una celda lleva el suyo; lo demás sin ancho ocupa la fila', () => {
    expect(columnasDe(celda('a', { ancho: 4 }))).toBe(4)
    expect(columnasDe(celda('a'))).toBe(12)
    expect(columnasDe({ tipo: 'variante', nodo: 'variante' })).toBe(12)
    expect(columnasDe({ tipo: 'total', ancho: 5 })).toBe(5)
  })

  it('acota de 1 a 12 y redondea', () => {
    expect([0, 1, 6.4, 6.5, 13, -2].map(acotarColumnas)).toEqual([1, 1, 6, 7, 12, 1])
    expect(textoDeLasColumnas(6)).toBe('6/12')
  })
})
