import { describe, expect, it } from 'vitest'
import type { ItemDeHoja, SeccionDeHoja } from './hoja'
import { soloConElVehiculo, vehiculoSuelto } from './lugar-del-vehiculo'

const subtotal: ItemDeHoja = {
  tipo: 'subtotal',
  nodo: 'cif',
  etiqueta: 'CIF',
  formato: 'usd',
  tono: null,
}
const vehiculo: ItemDeHoja = { tipo: 'vehiculo', ancho: 6 }
const seccion = (
  id: string,
  items: ItemDeHoja[],
  presentacion: SeccionDeHoja['presentacion'] = 'principal',
): SeccionDeHoja => ({ id, titulo: null, presentacion, items })

describe('el lugar del vehículo en la hoja', () => {
  it('va suelta sin la pieza en una sección principal; con ella, en su pieza', () => {
    expect(vehiculoSuelto([])).toBe(true)
    expect(vehiculoSuelto([seccion('a', [subtotal])])).toBe(true)
    expect(vehiculoSuelto([seccion('a', [subtotal]), seccion('b', [subtotal, vehiculo])])).toBe(
      false,
    )
    // Una avanzada no la ubica (la base la rechaza; si llegara, la hoja igual la pone suelta).
    expect(vehiculoSuelto([seccion('x', [vehiculo], 'avanzado')])).toBe(true)
  })

  it('una sección sólo con la pieza se esconde en la vista apilada; vacía o con algo más, no', () => {
    expect(soloConElVehiculo(seccion('a', [vehiculo]))).toBe(true)
    expect(soloConElVehiculo(seccion('a', [vehiculo, subtotal]))).toBe(false)
    expect(soloConElVehiculo(seccion('a', []))).toBe(false)
  })
})
