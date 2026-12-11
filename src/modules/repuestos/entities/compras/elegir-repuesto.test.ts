import { describe, expect, it } from 'vitest'
import { filtrarRepuestos } from './elegir-repuesto'

const REPUESTOS = [
  { id: 'a', descripcion: 'Bomba de agua' },
  { id: 'b', descripcion: 'Pastillas de freno' },
  { id: 'c', descripcion: 'Árbol de levas' },
]

describe('filtrarRepuestos', () => {
  it('sin texto devuelve todos en su orden', () => {
    expect(filtrarRepuestos(REPUESTOS, '  ').map((r) => r.id)).toEqual(['a', 'b', 'c'])
  })

  it('no distingue mayúsculas ni tildes', () => {
    expect(filtrarRepuestos(REPUESTOS, 'ARBOL').map((r) => r.id)).toEqual(['c'])
    expect(filtrarRepuestos(REPUESTOS, 'árbol').map((r) => r.id)).toEqual(['c'])
  })

  it('busca dentro de la descripción', () => {
    expect(filtrarRepuestos(REPUESTOS, 'de ').map((r) => r.id)).toEqual(['a', 'b', 'c'])
    expect(filtrarRepuestos(REPUESTOS, 'freno').map((r) => r.id)).toEqual(['b'])
  })

  it('sin coincidencias devuelve vacío', () => {
    expect(filtrarRepuestos(REPUESTOS, 'turbo')).toEqual([])
  })
})
