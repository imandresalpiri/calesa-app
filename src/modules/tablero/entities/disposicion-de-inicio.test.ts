import { describe, expect, it } from 'vitest'
import {
  cambiarBloque,
  disposicionDeInicio,
  firmaDeInicio,
  preferenciaDeInicio,
  type BloqueElegido,
} from './disposicion-de-inicio'

const VISIBLES = [{ clave: 'a' }, { clave: 'b' }, { clave: 'c' }]

function elegido(clave: string, resto: Partial<BloqueElegido> = {}): BloqueElegido {
  return { clave, visible: true, ancho: 'normal', ...resto }
}

describe('disposicionDeInicio', () => {
  it('sin preferencia, todo visible, de un ancho y en el orden del catálogo', () => {
    expect(disposicionDeInicio(VISIBLES, null)).toEqual([elegido('a'), elegido('b'), elegido('c')])
  })

  it('respeta el orden, lo oculto y el ancho de la persona', () => {
    const preferencia = [
      elegido('c', { ancho: 'doble' }),
      elegido('a', { visible: false }),
      elegido('b'),
    ]
    expect(disposicionDeInicio(VISIBLES, preferencia)).toEqual(preferencia)
  })

  it('un bloque que la preferencia no nombra va al final, visible', () => {
    expect(disposicionDeInicio(VISIBLES, [elegido('b', { visible: false })])).toEqual([
      elegido('b', { visible: false }),
      elegido('a'),
      elegido('c'),
    ])
  })

  it('ignora lo que no puede ver y las claves repetidas', () => {
    const preferencia = [elegido('ajeno'), elegido('b'), elegido('b', { visible: false })]
    expect(disposicionDeInicio(VISIBLES, preferencia)).toEqual([
      elegido('b'),
      elegido('a'),
      elegido('c'),
    ])
  })
})

describe('preferenciaDeInicio', () => {
  it('guarda las filas en su orden', () => {
    const filas = [elegido('b'), elegido('a')]
    expect(preferenciaDeInicio(filas, null)).toEqual(filas)
  })

  it('conserva en su lugar lo elegido de un bloque que hoy no puede ver', () => {
    const anterior = [elegido('a'), elegido('ajeno', { visible: false }), elegido('b')]
    expect(preferenciaDeInicio([elegido('b'), elegido('a')], anterior)).toEqual([
      elegido('b'),
      elegido('ajeno', { visible: false }),
      elegido('a'),
    ])
  })

  it('uno que estaba más allá del final queda al final', () => {
    const anterior = [elegido('a'), elegido('b'), elegido('ajeno')]
    expect(preferenciaDeInicio([elegido('a')], anterior).map((b) => b.clave)).toEqual([
      'a',
      'b',
      'ajeno',
    ])
  })
})

describe('cambiarBloque', () => {
  it('cambia sólo el que se nombra', () => {
    expect(cambiarBloque([elegido('a'), elegido('b')], 'b', { ancho: 'doble' })).toEqual([
      elegido('a'),
      elegido('b', { ancho: 'doble' }),
    ])
  })
})

describe('firmaDeInicio', () => {
  it('distingue fábrica, orden, visibilidad y ancho', () => {
    const firmas = [
      null,
      [],
      [elegido('a'), elegido('b')],
      [elegido('b'), elegido('a')],
      [elegido('a', { visible: false }), elegido('b')],
      [elegido('a', { ancho: 'doble' }), elegido('b')],
    ].map(firmaDeInicio)
    expect(new Set(firmas).size).toBe(firmas.length)
  })
})
