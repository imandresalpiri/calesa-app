import { describe, expect, it } from 'vitest'

import casos from './casos-del-cotizador.json'
import { costoPorFactor } from './costo-por-factor'
import { calcularLinea } from './formula'
import { leerSnapshot, type SnapshotDelCotizador } from './snapshot'

function snapshot(clave: string): SnapshotDelCotizador {
  const leido = leerSnapshot((casos.configs as Record<string, unknown>)[clave])
  if (!leido.ok) throw new Error(`la config ${clave} del archivo de casos no es un snapshot válido`)
  return leido.snapshot
}

describe('costoPorFactor', () => {
  it('el caso K1 (costo 80, factor 1,35) da 108, y 108 + logística 15 + caja 10 es su unitario', () => {
    const k1 = casos.casos.find((c) => c.nombre === 'K1')
    expect(k1).toBeDefined()
    const config = snapshot(k1?.config ?? 'A')
    const costoConFactor = costoPorFactor(config, k1?.costo ?? null)
    expect(costoConFactor).toBe('108.00')
    expect(Number(costoConFactor) + 15 + 10).toBe(Number(k1?.esperado.unitario))
    expect(
      calcularLinea(config, {
        bloque: 'importado',
        cantidad: 1,
        costo: k1?.costo ?? null,
        logistica: null,
        caja: k1?.caja ?? null,
      }).unitario,
    ).toBe(k1?.esperado.unitario)
  })

  it('el factor del snapshot manda: el caso B usa 1,20', () => {
    expect(costoPorFactor(snapshot('B'), '240.00')).toBe('288.00')
  })

  it('99,99 × 1,35 = 134,9865 baja a 134,99 (la mitad hacia arriba)', () => {
    expect(costoPorFactor(snapshot('A'), '99.99')).toBe('134.99')
  })

  it('sin costo, o con un texto que no es monto, no hay cifra', () => {
    expect(costoPorFactor(snapshot('A'), null)).toBeNull()
    expect(costoPorFactor(snapshot('A'), '1,5')).toBeNull()
  })

  it('un costo escrito sin decimales vale lo mismo', () => {
    expect(costoPorFactor(snapshot('A'), '80')).toBe('108.00')
  })
})
