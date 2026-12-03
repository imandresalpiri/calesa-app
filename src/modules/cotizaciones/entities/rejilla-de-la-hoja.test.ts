import { describe, expect, it } from 'vitest'
import {
  altoSirve,
  ANCHO_MINIMO_DE_UNA_PIEZA,
  colocarEnFlujo,
  COLUMNAS_DE_CADA_ANCHO,
  columnasDeLaCelda,
  corteDe,
  corteDeLaRejilla,
  CORTES,
} from './rejilla-de-la-hoja'

describe('la rejilla de la hoja', () => {
  it('completo, mitad y tercio son 12, 6 y 4 columnas; un número es su número', () => {
    expect(columnasDeLaCelda('completo')).toBe(12)
    expect(columnasDeLaCelda('mitad')).toBe(6)
    expect(columnasDeLaCelda('tercio')).toBe(4)
    expect(columnasDeLaCelda(8)).toBe(8)
    expect(COLUMNAS_DE_CADA_ANCHO).toEqual({ completo: 12, mitad: 6, tercio: 4 })
  })
  it('el corte de cada ancho: el primero que le da 16 rem (mitad desde 32 y tercio desde 48) y, para 1 y 2 columnas, el último', () => {
    const cortes = Array.from({ length: 12 }, (_, i) => corteDe(i + 1))
    expect(cortes).toEqual([
      '5xl',
      '5xl',
      '5xl',
      '3xl',
      '2xl',
      'lg',
      'lg',
      'lg',
      'lg',
      'lg',
      'lg',
      'siempre',
    ])
    for (let n = 3; n < 12; n++) {
      const corte = corteDe(n)
      if (corte === 'siempre') continue
      expect((CORTES[corte] * n) / 12).toBeGreaterThanOrEqual(ANCHO_MINIMO_DE_UNA_PIEZA)
    }
  })
  it('el alto sólo sirve si la pieza no ocupa la fila entera', () => {
    expect(altoSirve(12)).toBe(false)
    expect(altoSirve(11)).toBe(true)
    expect(altoSirve(1)).toBe(true)
  })
})

describe('la rejilla libre', () => {
  it('colocarEnFlujo: lo que no cabe baja, el hueco detrás de una alta queda y 12 columnas ocupan la fila', () => {
    expect(
      colocarEnFlujo([
        { ancho: 8, alto: 1 },
        { ancho: 6, alto: 1 },
      ]),
    ).toEqual([
      { columna: 1, fila: 1 },
      { columna: 1, fila: 2 },
    ])
    // La alta ocupa las filas 1 a 4 en las columnas 1 a 6: la de 6 va al lado y la siguiente, debajo de esa (el cursor no vuelve atrás).
    expect(
      colocarEnFlujo([
        { ancho: 6, alto: 4 },
        { ancho: 6, alto: 1 },
        { ancho: 6, alto: 1 },
        { ancho: 12, alto: 1 },
      ]),
    ).toEqual([
      { columna: 1, fila: 1 },
      { columna: 7, fila: 1 },
      { columna: 7, fila: 2 },
      { columna: 1, fila: 5 },
    ])
  })

  it('corteDeLaRejilla: el más exigente de sus piezas; sin piezas o todas de 12, siempre', () => {
    expect(corteDeLaRejilla(['lg', '5xl', 'siempre'])).toBe('5xl')
    expect(corteDeLaRejilla([corteDe(12), corteDe(12)])).toBe('siempre')
    expect(corteDeLaRejilla([])).toBe('siempre')
    // Tres tipos de cambio, uno de una sola columna: la rejilla llega en una laptop (64 rem).
    expect(corteDeLaRejilla([1, 4, 4].map(corteDe))).toBe('5xl')
  })
})
