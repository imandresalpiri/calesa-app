import { describe, expect, it } from 'vitest'
import { textoDeLaActualizacion } from './actualizacion-del-vehiculo'

const AHORA = new Date('2026-11-28T16:00:00.000Z')
const ZONA = 'America/La_Paz'

describe('textoDeLaActualizacion', () => {
  it('con fuente y en el último día, relativa', () => {
    expect(
      textoDeLaActualizacion({
        fecha: '2026-11-28T15:55:00.000Z',
        conFuente: true,
        ahora: AHORA,
        zona: ZONA,
      }),
    ).toBe('Actualizado hace 5 minutos')
  })

  it('con fuente y de antes, la fecha', () => {
    expect(
      textoDeLaActualizacion({
        fecha: '2026-11-20T15:00:00.000Z',
        conFuente: true,
        ahora: AHORA,
        zona: ZONA,
      }),
    ).toBe('Actualizado el 20 nov 2026')
  })

  it('sin fuente, la fecha de los datos', () => {
    expect(
      textoDeLaActualizacion({
        fecha: '2026-11-28T15:55:00.000Z',
        conFuente: false,
        ahora: AHORA,
        zona: ZONA,
      }),
    ).toBe('Datos del 28 nov 2026')
  })
})
