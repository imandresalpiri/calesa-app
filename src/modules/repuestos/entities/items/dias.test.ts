import { describe, expect, it } from 'vitest'
import { diasEnElEstado, haceCuantoEnElEstado } from './dias'

const ZONA = 'America/La_Paz'
const AHORA = '2026-12-12T15:00:00Z'

describe('haceCuantoEnElEstado', () => {
  it('cuenta días de calendario de la empresa, no bloques de 24 horas', () => {
    expect(haceCuantoEnElEstado('2026-12-12T09:00:00Z', AHORA, ZONA)).toBe('hoy')
    // 02:00 en La Paz del día 11 y 11:00 del 12: pasó un día de calendario con 13 horas.
    expect(haceCuantoEnElEstado('2026-12-11T06:00:00Z', AHORA, ZONA)).toBe('hace 1 día')
    expect(haceCuantoEnElEstado('2026-11-30T10:00:00Z', AHORA, ZONA)).toBe('hace 12 días')
  })

  it('un instante de mañana (reloj adelantado) no da días negativos', () => {
    expect(diasEnElEstado('2026-12-14T10:00:00Z', AHORA, ZONA)).toBe(0)
  })
})
