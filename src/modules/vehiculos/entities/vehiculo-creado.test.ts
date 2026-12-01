import { describe, expect, it } from 'vitest'
import { salidasDelCreado } from './vehiculo-creado'

const ID = '0b8e2c1e-5a8f-4f37-9d2b-6c1f9a0e3d21'

describe('salidasDelCreado', () => {
  it('de menor a mayor: cotizar y, la principal, la ficha', () => {
    expect(
      salidasDelCreado(ID, { ruta: '/cotizaciones/nuevo?origen=o1', claveDelVehiculo: 'vehiculo' }),
    ).toEqual([
      {
        etiqueta: 'Cotizar este vehículo',
        href: `/cotizaciones/nuevo?origen=o1&vehiculo=${ID}`,
        marca: 'cotizar',
      },
      { etiqueta: 'Ver la ficha', href: `/vehiculos/${ID}`, marca: 'ficha' },
    ])
  })

  it('sin poder cotizar en el origen, sólo la ficha', () => {
    expect(salidasDelCreado(ID, null).map((s) => s.etiqueta)).toEqual(['Ver la ficha'])
  })
})
