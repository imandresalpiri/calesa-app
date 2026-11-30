import { describe, expect, it } from 'vitest'
import { textoDeLaActualizacion, tituloDeActualizarElVehiculo } from './actualizacion-del-vehiculo'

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

describe('tituloDeActualizarElVehiculo', () => {
  const con = { ahora: AHORA, zona: ZONA, enLinea: true }

  it('dice cuándo fue la última: relativa en el último día, la fecha antes', () => {
    expect(tituloDeActualizarElVehiculo({ ...con, fecha: '2026-11-28T14:00:00.000Z' })).toBe(
      'Actualizar datos del vehículo · Última: hace 2 horas',
    )
    expect(tituloDeActualizarElVehiculo({ ...con, fecha: '2026-11-20T15:00:00.000Z' })).toBe(
      'Actualizar datos del vehículo · Última: 20 nov 2026',
    )
  })

  it('sin fecha, sólo el nombre; sin conexión, por qué está apagado', () => {
    expect(tituloDeActualizarElVehiculo({ ...con, fecha: null })).toBe(
      'Actualizar datos del vehículo',
    )
    expect(
      tituloDeActualizarElVehiculo({ ...con, fecha: '2026-11-28T14:00:00.000Z', enLinea: false }),
    ).toBe('Actualizar datos del vehículo · No hay conexión.')
  })
})
