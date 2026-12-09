import { describe, expect, it } from 'vitest'
import type { NodoDeLaCadena, TipoDeNodo } from './cadena'
import { caminoQueSigue } from './camino-que-sigue'

const nodo = (
  nombre: string,
  tipo: TipoDeNodo,
  faseId: string | null = nombre,
): NodoDeLaCadena => ({
  clave: nombre,
  faseId,
  nombre,
  color: '#123456',
  tipo,
  jubilada: false,
  entro: null,
  quienEntro: null,
  notaEntro: null,
  salio: null,
  quienSalio: null,
  notaSalio: null,
})

describe('caminoQueSigue', () => {
  it('la actual, la siguiente y las que vienen; las pasadas no', () => {
    const camino = caminoQueSigue([
      nodo('A', 'pasada'),
      nodo('B', 'actual'),
      nodo('C', 'falta'),
      nodo('D', 'falta'),
    ])
    expect(camino?.pasos.map((p) => [p.nombre, p.momento])).toEqual([
      ['B', 'actual'],
      ['C', 'siguiente'],
      ['D', 'despues'],
    ])
    expect(camino?.sigue).toBe(false)
  })

  it('corta en cuatro y dice que sigue', () => {
    const camino = caminoQueSigue([
      nodo('A', 'actual'),
      ...['B', 'C', 'D', 'E'].map((n) => nodo(n, 'falta')),
    ])
    expect(camino?.pasos).toHaveLength(4)
    expect(camino?.sigue).toBe(true)
  })

  it('nada sin fase o en el final', () => {
    expect(caminoQueSigue([nodo('Sin fase', 'actual', null), nodo('A', 'falta')])).toBeNull()
    expect(caminoQueSigue([nodo('A', 'pasada'), nodo('B', 'actual')])).toBeNull()
  })
})
