import { describe, expect, it } from 'vitest'
import { resumenDeActualizarLosDatos } from './actualizar-datos-del-vehiculo'

describe('resumenDeActualizarLosDatos', () => {
  it('dice si escribió algo o si la consulta no trajo nada nuevo', () => {
    expect(resumenDeActualizarLosDatos(3, [])).toBe('Datos del vehículo actualizados.')
    expect(resumenDeActualizarLosDatos(0, [])).toBe('La consulta no trajo datos nuevos.')
  })

  it('nombra lo editado que se conservó', () => {
    expect(resumenDeActualizarLosDatos(1, ['Kilometraje', 'Color'])).toBe(
      'Datos del vehículo actualizados. Se conservó lo que editaste: Kilometraje, Color.',
    )
    expect(resumenDeActualizarLosDatos(0, ['Color'])).toBe(
      'La consulta no trajo datos nuevos. Se conservó lo que editaste: Color.',
    )
  })
})
