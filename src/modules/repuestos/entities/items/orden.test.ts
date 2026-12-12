import { describe, expect, it } from 'vitest'
import { leerOrdenDeItems, ordenarItems } from './orden'

const fase = (id: string) => ({ id, nombre: id, color: '#000', esFinal: false })
const fila = (id: string, f: string | null, desde: string | null) => ({
  id,
  fase: f === null ? null : fase(f),
  faseDesde: desde,
})
const LUGAR = new Map([
  ['comprar', 0],
  ['transito', 1],
])
const ids = (filas: readonly { id: string }[]) => filas.map((f) => f.id)

const FILAS = [
  fila('a', 'transito', '2026-12-01T10:00:00Z'),
  fila('b', null, null),
  fila('c', 'comprar', '2026-12-10T10:00:00Z'),
  fila('d', 'comprar', '2026-11-20T10:00:00Z'),
  fila('e', 'jubilada', '2026-11-01T10:00:00Z'),
]

describe('leerOrdenDeItems', () => {
  it('lo que no es un orden de la lista es el de siempre', () => {
    expect(leerOrdenDeItems('sin_moverse')).toBe('sin_moverse')
    expect(leerOrdenDeItems('por_paso')).toBe('por_paso')
    expect(leerOrdenDeItems('x')).toBe('por_paso')
    expect(leerOrdenDeItems(null)).toBe('por_paso')
  })
})

describe('ordenarItems', () => {
  it('por paso: el orden del flujo, las fases que no están en él después y sin estado al final; lo que empata, como estaba', () => {
    expect(ids(ordenarItems(FILAS, 'por_paso', LUGAR))).toEqual(['c', 'd', 'a', 'e', 'b'])
  })

  it('sin flujo legible, por paso deja las fases juntas en el orden de la hoja y sin estado al final', () => {
    expect(ids(ordenarItems(FILAS, 'por_paso', null))).toEqual(['a', 'c', 'd', 'e', 'b'])
  })

  it('más tiempo sin moverse: el instante más viejo primero y sin estado al final', () => {
    expect(ids(ordenarItems(FILAS, 'sin_moverse', LUGAR))).toEqual(['e', 'd', 'a', 'c', 'b'])
  })

  it('no toca la lista que recibe', () => {
    const copia = [...FILAS]
    ordenarItems(FILAS, 'sin_moverse', LUGAR)
    expect(FILAS).toEqual(copia)
  })
})
