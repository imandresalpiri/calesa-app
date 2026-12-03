import { describe, expect, it } from 'vitest'
import {
  acotarColumnas,
  alineacionDeLasFilas,
  anchoConLaLetra,
  celdaBajo,
  columnasPorBorde,
  escalaParaEntrar,
  filasPorBorde,
  inicioDeLasFilas,
  rectanguloDeLaMarca,
  type GeometriaDeLaRejilla,
} from './geometria'

// 12 columnas de 90 px con huecos de 10 (1.190 px), tres filas de 50, 40 y 60 con huecos de 20, y un relleno de 8 px.
const G: GeometriaDeLaRejilla = {
  izquierda: 8,
  arriba: 8,
  columnas: Array<number>(12).fill(90),
  filas: [50, 40, 60],
  huecoX: 10,
  huecoY: 20,
  altoDeUnaFilaNueva: 40,
}

describe('la celda bajo un punto', () => {
  it('cuenta columnas y filas con la mitad de cada hueco para cada lado', () => {
    expect(celdaBajo({ x: 8, y: 8 }, G, 4)).toEqual({ columna: 1, fila: 1 })
    // La columna 7 empieza en 8 + 6 × 100 = 608; la fila 2 en 8 + 70 = 78.
    expect(celdaBajo({ x: 610, y: 80 }, G, 4)).toEqual({ columna: 7, fila: 2 })
    // En la mitad izquierda del hueco entre la 1 y la 2, la 1; en la derecha, la 2.
    expect(celdaBajo({ x: 8 + 94, y: 8 }, G, 4).columna).toBe(1)
    expect(celdaBajo({ x: 8 + 96, y: 8 }, G, 4).columna).toBe(2)
  })

  it('antes del borde, la primera; más allá, la última columna y la fila máxima', () => {
    expect(celdaBajo({ x: -50, y: -50 }, G, 4)).toEqual({ columna: 1, fila: 1 })
    expect(celdaBajo({ x: 5000, y: 5000 }, G, 4)).toEqual({ columna: 12, fila: 4 })
    // Debajo de la última medida, las filas nuevas miden lo de una fila vacía: la 4 empieza en 8 + 210 = 218.
    expect(celdaBajo({ x: 8, y: 240 }, G, 6).fila).toBe(4)
    expect(celdaBajo({ x: 8, y: 240 + 60 }, G, 6).fila).toBe(5)
    expect(celdaBajo({ x: 8, y: 240 }, G, 3).fila).toBe(3)
  })
})

describe('la marca y el borde', () => {
  it('el recuadro de la pieza en su destino, cortado en el borde de las 12 columnas', () => {
    expect(rectanguloDeLaMarca({ columna: 7, fila: 2 }, { ancho: 6, alto: 2 }, G)).toEqual({
      izquierda: 608,
      arriba: 78,
      ancho: 6 * 90 + 5 * 10,
      alto: 40 + 20 + 60,
    })
    expect(rectanguloDeLaMarca({ columna: 10, fila: 4 }, { ancho: 6, alto: 1 }, G)).toEqual({
      izquierda: 908,
      arriba: 218,
      ancho: 3 * 90 + 2 * 10,
      alto: 40,
    })
  })

  it('el borde inferior pide las filas hasta donde se lleva, de 1 a 4', () => {
    // Una pieza en la fila 2 (empieza en 78, mide 40): hasta 108 sigue en una; en la 3 (desde 138), dos.
    expect(filasPorBorde(100, G, 2, 4)).toBe(1)
    expect(filasPorBorde(140, G, 2, 4)).toBe(2)
    expect(filasPorBorde(-100, G, 2, 4)).toBe(1)
    expect(filasPorBorde(5000, G, 2, 4)).toBe(4)
  })
})

describe('dónde empieza la primera fila', () => {
  const filas = [50, 40, 60]

  it('al inicio, o sin lo que sobre, en 0', () => {
    expect(inicioDeLasFilas({ alto: 400, filas, hueco: 20, alineadas: 'inicio' })).toBe(0)
    // Las filas y sus dos huecos miden 190: con 190 o menos no sobra nada.
    expect(inicioDeLasFilas({ alto: 190, filas, hueco: 20, alineadas: 'fin' })).toBe(0)
    expect(inicioDeLasFilas({ alto: 150, filas, hueco: 20, alineadas: 'fin' })).toBe(0)
    expect(inicioDeLasFilas({ alto: 400, filas: [], hueco: 20, alineadas: 'fin' })).toBe(0)
  })

  it('al final, después de lo que sobra (las filas con sus huecos)', () => {
    expect(inicioDeLasFilas({ alto: 400, filas, hueco: 20, alineadas: 'fin' })).toBe(210)
    expect(inicioDeLasFilas({ alto: 100, filas: [60], hueco: 20, alineadas: 'fin' })).toBe(40)
  })

  it('al final con cualquier forma de `end` que devuelva el navegador; con lo demás, al inicio', () => {
    for (const valor of ['end', 'flex-end', 'flow-end', 'safe end', 'unsafe flex-end', ' end '])
      expect(alineacionDeLasFilas(valor), valor).toBe('fin')
    for (const valor of [
      'normal',
      'start',
      'flex-start',
      'flow-start',
      'stretch',
      'center',
      'space-between',
      '',
    ])
      expect(alineacionDeLasFilas(valor), valor).toBe('inicio')
  })

  it('sumado al relleno, la celda bajo un punto y la marca caen en la fila que se ve', () => {
    const g: GeometriaDeLaRejilla = { ...G, arriba: G.arriba + 210 }
    // La fila 2 empieza en 8 + 210 + 70 = 288.
    expect(celdaBajo({ x: 8, y: 290 }, g, 4)).toEqual({ columna: 1, fila: 2 })
    expect(rectanguloDeLaMarca({ columna: 1, fila: 2 }, { ancho: 1, alto: 1 }, g).arriba).toBe(288)
  })
})

describe('el ancho por el borde y la escala del lienzo', () => {
  it('acota de 1 a 12 y redondea', () => {
    expect([0, 1, 6.4, 6.5, 13, -2].map(acotarColumnas)).toEqual([1, 1, 6, 7, 12, 1])
  })

  it('el borde arrastrado da lo que mide desde el inicio de la pieza, en columnas de su rejilla', () => {
    expect(columnasPorBorde(300, 1200, 6)).toBe(3)
    expect(columnasPorBorde(1250, 1200, 6)).toBe(12)
    expect(columnasPorBorde(-40, 1200, 6)).toBe(1)
    expect(columnasPorBorde(300, 0, 6)).toBe(6)
    expect(columnasPorBorde(Number.NaN, 1200, 6)).toBe(6)
  })

  it('el alto por el borde topa en el máximo de quien lo usa', () => {
    expect(filasPorBorde(5000, G, 2, 6)).toBe(6)
  })

  it('el lienzo se achica para entrar y nunca agranda', () => {
    expect(escalaParaEntrar(1280, 640)).toBe(0.5)
    expect(escalaParaEntrar(412, 1000)).toBe(1)
    expect(escalaParaEntrar(412, 0)).toBe(1)
  })

  it('el lienzo que sigue la letra crece con ella; una letra sin medir deja el de siempre', () => {
    expect(anchoConLaLetra(1280, 16)).toBe(1280)
    expect(anchoConLaLetra(1280, 20)).toBe(1600)
    expect(anchoConLaLetra(1280, 0)).toBe(1280)
    expect(anchoConLaLetra(1280, Number.NaN)).toBe(1280)
  })
})
