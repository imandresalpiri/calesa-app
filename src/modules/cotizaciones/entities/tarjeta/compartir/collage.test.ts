import { describe, expect, it } from 'vitest'
import { acomodoDelCollage, celdasDelCollage, recorteQueCubre } from './collage'

const CUADRADO = { ancho: 1080, alto: 1080 }
const VERTICAL = { ancho: 1080, alto: 1350 }
const HISTORIA = { ancho: 1080, alto: 1920 }

describe('acomodoDelCollage', () => {
  it('de 1 a 12 fotos usa la menor cantidad cercana', () => {
    const usa = Array.from(
      { length: 12 },
      (_, i) => acomodoDelCollage(i + 1, CUADRADO)?.usa ?? null,
    )
    expect(usa).toEqual([null, 2, 3, 4, 4, 6, 6, 6, 9, 9, 9, 9])
  })

  it('cada acomodo tiene una celda por foto', () => {
    for (const n of [2, 3, 4, 6, 9]) {
      for (const formato of [CUADRADO, VERTICAL, HISTORIA]) {
        expect(acomodoDelCollage(n, formato)?.celdas).toHaveLength(n)
      }
    }
  })

  it('2 en columnas en el cuadrado y en filas en lo alto', () => {
    expect(acomodoDelCollage(2, CUADRADO)?.celdas[1]).toEqual({ x: 0.5, y: 0, ancho: 0.5, alto: 1 })
    expect(acomodoDelCollage(2, VERTICAL)?.celdas[1]).toEqual({ x: 0, y: 0.5, ancho: 1, alto: 0.5 })
  })

  it('6 en tres columnas, y en dos en Historia', () => {
    expect(acomodoDelCollage(6, CUADRADO)?.celdas[2]?.x).toBeCloseTo(2 / 3)
    expect(acomodoDelCollage(6, HISTORIA)?.celdas[2]).toEqual({
      x: 0,
      y: 1 / 3,
      ancho: 0.5,
      alto: 1 / 3,
    })
  })
})

describe('celdasDelCollage', () => {
  it('deja la misma separación entre fotos y contra el borde', () => {
    const acomodo = acomodoDelCollage(4, CUADRADO)
    if (acomodo === null) throw new Error('sin acomodo')
    const [a, b, c] = celdasDelCollage(acomodo, CUADRADO, 8)
    expect(a).toEqual({ x: 8, y: 8, ancho: 528, alto: 528 })
    expect(b).toEqual({ x: 544, y: 8, ancho: 528, alto: 528 })
    expect(c?.y).toBe(544)
  })

  it('la grande de 3 ocupa todo el ancho', () => {
    const acomodo = acomodoDelCollage(3, VERTICAL)
    if (acomodo === null) throw new Error('sin acomodo')
    const [grande, izquierda, derecha] = celdasDelCollage(acomodo, VERTICAL, 8)
    expect(grande?.ancho).toBe(1064)
    expect((izquierda?.ancho ?? 0) + (derecha?.ancho ?? 0) + 8).toBe(1064)
  })
})

describe('recorteQueCubre', () => {
  it('una foto apaisada en una celda cuadrada: el centro, a lo alto entero', () => {
    expect(recorteQueCubre({ ancho: 1600, alto: 1200 }, { ancho: 500, alto: 500 })).toEqual({
      x: 200,
      y: 0,
      ancho: 1200,
      alto: 1200,
    })
  })

  it('una foto vertical en una celda apaisada: el centro, a lo ancho entero', () => {
    expect(recorteQueCubre({ ancho: 1200, alto: 1600 }, { ancho: 600, alto: 300 })).toEqual({
      x: 0,
      y: 500,
      ancho: 1200,
      alto: 600,
    })
  })

  it('con la misma proporción, la foto entera', () => {
    expect(recorteQueCubre({ ancho: 800, alto: 400 }, { ancho: 400, alto: 200 })).toEqual({
      x: 0,
      y: 0,
      ancho: 800,
      alto: 400,
    })
  })
})
