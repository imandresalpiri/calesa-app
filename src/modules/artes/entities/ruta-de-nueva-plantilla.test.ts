import { describe, expect, it } from 'vitest'
import {
  cotizacionDelEjemploPedida,
  eleccionAlCrear,
  rutaDeNuevaPlantilla,
} from './ruta-de-nueva-plantilla'

const ORIGEN = '11111111-1111-4111-8111-111111111111'
const OTRO_ORIGEN = '22222222-2222-4222-8222-222222222222'
const COTIZACION = '33333333-3333-4333-8333-333333333333'
const VEHICULO = '44444444-4444-4444-8444-444444444444'

describe('«Crear una nueva» desde compartir una cotización', () => {
  it('abre «Nueva plantilla» en el origen con la cotización de ejemplo', () => {
    expect(rutaDeNuevaPlantilla({ origenId: ORIGEN, cotizacionId: COTIZACION })).toBe(
      `/artes?panel=nueva&origen=${ORIGEN}&ejemplo=${COTIZACION}`,
    )
  })

  it('un id que no es un guid no va en la URL', () => {
    expect(rutaDeNuevaPlantilla({ origenId: 'x', cotizacionId: 'de-hoy' })).toBe(
      '/artes?panel=nueva',
    )
    expect(rutaDeNuevaPlantilla({ origenId: ORIGEN, cotizacionId: null })).toBe(
      `/artes?panel=nueva&origen=${ORIGEN}`,
    )
  })

  it('la página lee la cotización sólo con «Nueva plantilla» abierto y un guid', () => {
    expect(cotizacionDelEjemploPedida({ panel: 'nueva', ejemplo: COTIZACION })).toBe(COTIZACION)
    expect(cotizacionDelEjemploPedida({ ejemplo: COTIZACION })).toBeNull()
    expect(cotizacionDelEjemploPedida({ panel: 'eliminar', ejemplo: COTIZACION })).toBeNull()
    expect(cotizacionDelEjemploPedida({ panel: 'nueva', ejemplo: 'nada' })).toBeNull()
    expect(cotizacionDelEjemploPedida({ panel: 'nueva', ejemplo: [COTIZACION] })).toBeNull()
  })

  it('al crear se recuerda la elección sólo en el origen de la cotización', () => {
    const eleccion = { vehiculoId: VEHICULO, cotizacionId: COTIZACION, leadId: null }
    const ejemplo = { origenId: ORIGEN, eleccion }
    expect(eleccionAlCrear(ejemplo, ORIGEN)).toEqual(eleccion)
    expect(eleccionAlCrear(ejemplo, OTRO_ORIGEN)).toBeNull()
    expect(eleccionAlCrear(null, ORIGEN)).toBeNull()
  })
})
