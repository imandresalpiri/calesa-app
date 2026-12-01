import { describe, expect, it } from 'vitest'
import { cotizacionConQueAbre } from './cotizacion-con-que-abre'

const A = '11111111-1111-4111-8111-111111111111'
const B = '22222222-2222-4222-8222-222222222222'
const C = '33333333-3333-4333-8333-333333333333'

describe('cotizacionConQueAbre', () => {
  it('abre con la aprobada aunque haya otras más nuevas', () => {
    expect(cotizacionConQueAbre({ fijada: { id: A }, filas: [{ id: B }, { id: A }] })).toBe(A)
  })

  it('sin aprobada, abre con la más reciente que quien mira ve (la primera de la página)', () => {
    expect(cotizacionConQueAbre({ fijada: null, filas: [{ id: B }, { id: C }] })).toBe(B)
  })

  it('sin ninguna cotización que quien mira vea, no hay con cuál abrir', () => {
    expect(cotizacionConQueAbre({ fijada: null, filas: [] })).toBeNull()
  })
})
