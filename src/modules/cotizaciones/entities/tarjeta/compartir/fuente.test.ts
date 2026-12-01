import { describe, expect, it } from 'vitest'
import {
  claveDeLaFuente,
  deLaCotizacion,
  delVehiculo,
  rutaDeLaFuente,
  rutaParaAgregarFotos,
} from './fuente'

const ID = '11111111-1111-4111-8111-111111111111'

describe('la fuente de «Compartir»', () => {
  it('cada fuente lee bajo su propia página', () => {
    expect(rutaDeLaFuente(deLaCotizacion(ID))).toBe(`/cotizaciones/${ID}`)
    expect(rutaDeLaFuente(delVehiculo(ID))).toBe(`/vehiculos/${ID}`)
  })

  it('el mismo id de una cotización y de un vehículo no se confunde en memoria', () => {
    expect(claveDeLaFuente(deLaCotizacion(ID))).not.toBe(claveDeLaFuente(delVehiculo(ID)))
  })

  it('agregar fotos lleva a «Editar imágenes» de la ficha', () => {
    expect(rutaParaAgregarFotos(ID)).toBe(`/vehiculos/${ID}?panel=imagenes`)
  })
})
