import { describe, expect, it } from 'vitest'
import { CLAVE_SIN_FASE, pastillasDeEstado } from './pastillas'

const fase = (id: string, nombre: string) => ({
  fase: { id, nombre, color: `#${id}`, esFinal: false },
})
const sin = { fase: null }

describe('pastillasDeEstado', () => {
  const FILAS = [
    fase('b', 'En tránsito'),
    fase('a', 'Comprando'),
    sin,
    fase('b', 'En tránsito'),
    fase('z', 'Perdido'),
  ]
  const LUGAR = new Map([
    ['a', 0],
    ['b', 1],
  ])

  it('una por estado con repuestos, en el orden del flujo, y «Sin estado» al final', () => {
    const p = pastillasDeEstado(FILAS, LUGAR, false)
    expect(p.map((x) => [x.clave, x.nombre, x.cuenta])).toEqual([
      ['a', 'Comprando', '1'],
      ['b', 'En tránsito', '2'],
      ['z', 'Perdido', '1'],
      [CLAVE_SIN_FASE, 'Sin estado', '1'],
    ])
    expect(p[0]?.color).toBe('#a')
    expect(p[3]?.color).toBeNull()
  })

  it('sin flujo, por nombre', () => {
    expect(pastillasDeEstado(FILAS, null, false).map((x) => x.nombre)).toEqual([
      'Comprando',
      'En tránsito',
      'Perdido',
      'Sin estado',
    ])
  })

  it('con la hoja topada, ninguna cuenta es un total exacto', () => {
    expect(pastillasDeEstado(FILAS, LUGAR, true).map((x) => x.cuenta)).toEqual([
      '1+',
      '2+',
      '1+',
      '1+',
    ])
  })

  it('sin repuestos, ninguna', () => {
    expect(pastillasDeEstado([], LUGAR, false)).toEqual([])
  })
})
