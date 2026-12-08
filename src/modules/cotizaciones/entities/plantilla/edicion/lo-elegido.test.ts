import { describe, expect, it } from 'vitest'
import { celda, grilla, texto, VACIO } from './edicion.soporte'
import {
  contenidoDeLoElegido,
  cuadriculaDeLaMuestra,
  nombreDeLoElegido,
  tipoDelContenido,
} from './lo-elegido'
import { mapaDeLaGrilla } from './mapa-de-la-grilla'

const enCeldas = { tipo: 'celdas' as const, ancla: { f: 0, k: 0 }, foco: { f: 0, k: 0 } }
const p = grilla(4, 3, [
  celda('a', 0, 0, texto('Hola')),
  celda('b', 0, 1, texto('Hola')),
  { ...celda('c', 1, 0, texto('Combinada')), abarca_columnas: 2, abarca_filas: 2 },
  celda('d', 3, 2, { tipo: 'logo' }),
])
const mapa = mapaDeLaGrilla(p)

describe('nombreDeLoElegido', () => {
  it('una casilla, una combinación entera o un rango', () => {
    expect(nombreDeLoElegido(enCeldas, { f0: 3, k0: 1, f1: 3, k1: 1 }, mapa, p)).toBe('B4')
    expect(nombreDeLoElegido(enCeldas, { f0: 1, k0: 0, f1: 2, k1: 1 }, mapa, p)).toBe('A2')
    expect(nombreDeLoElegido(enCeldas, { f0: 0, k0: 0, f1: 2, k1: 2 }, mapa, p)).toBe('A1:C3')
  })

  it('columnas enteras', () => {
    const columnas = { tipo: 'columnas' as const, desde: 1, hasta: 1 }
    expect(nombreDeLoElegido(columnas, { f0: 0, k0: 1, f1: 3, k1: 1 }, mapa, p)).toBe('Columna B')
    expect(nombreDeLoElegido(columnas, { f0: 0, k0: 0, f1: 3, k1: 2 }, mapa, p)).toBe(
      'Columnas A a C',
    )
  })
})

describe('contenidoDeLoElegido', () => {
  it('el mismo en todas, o ninguno en las vacías', () => {
    expect(contenidoDeLoElegido(p, mapa, { f0: 0, k0: 0, f1: 0, k1: 1 })).toEqual({
      varias: false,
      contenido: texto('Hola'),
    })
    expect(contenidoDeLoElegido(p, mapa, { f0: 3, k0: 0, f1: 3, k1: 1 })).toEqual({
      varias: false,
      contenido: null,
    })
  })

  it('cosas distintas, también un texto junto a una casilla vacía', () => {
    for (const r of [
      { f0: 0, k0: 1, f1: 0, k1: 2 },
      { f0: 3, k0: 1, f1: 3, k1: 2 },
    ])
      expect(contenidoDeLoElegido(p, mapa, r)).toEqual({ varias: true, contenido: null })
  })

  it('un texto sin letras y una casilla vacía se ven igual', () => {
    const q = grilla(1, 2, [celda('a', 0, 0, texto(''))])
    expect(contenidoDeLoElegido(q, mapaDeLaGrilla(q), { f0: 0, k0: 0, f1: 0, k1: 1 }).varias).toBe(
      false,
    )
  })

  it('la lista de respaldo y las condiciones son «Dato»', () => {
    expect(tipoDelContenido({ tipo: 'respaldo', datos: [] })).toBe('dato')
    expect(tipoDelContenido(null)).toBe('vacio')
    expect(tipoDelContenido(VACIO)).toBe('vacio')
  })
})

describe('cuadriculaDeLaMuestra', () => {
  it('sólo lo elegido, con las combinaciones recortadas y la fila siempre a la vista', () => {
    const oculta = {
      ...p,
      filas: p.filas.map((f) => ({ ...f, ocultar_si: 'no_aplica' as const, nodo: 'n' })),
    }
    const muestra = cuadriculaDeLaMuestra(oculta, mapa, { f0: 2, k0: 1, f1: 2, k1: 2 }, false)
    expect(muestra.columnas.map((c) => c.id)).toEqual(['k2', 'k3'])
    expect(muestra.filas).toEqual([{ id: 'f3', alto: 25, ocultar_si: 'nunca' }])
    expect(muestra.celdas).toEqual([
      {
        id: 'c',
        fila: 'f3',
        columna: 'k2',
        abarca_filas: 1,
        abarca_columnas: 1,
        contenido: texto('Combinada'),
      },
    ])
  })

  it('la de una fila conserva su «Ocultar si…»', () => {
    const muestra = cuadriculaDeLaMuestra(p, mapa, { f0: 0, k0: 0, f1: 0, k1: 2 }, true)
    expect(muestra.filas).toEqual([p.filas[0]])
    expect(muestra.celdas.map((c) => c.id)).toEqual(['a', 'b'])
  })
})
