import { describe, expect, it } from 'vitest'
import { MAXIMO_DE_ITEMS_DEL_DISENO } from '../diseno'
import { celda, disenoDe, seccion } from './diseno-de-prueba.soporte'
import {
  admiteElVehiculo,
  dondeVaElVehiculo,
  MOTIVO_DEL_VEHICULO_FUERA_DE_LUGAR,
  motivoParaElVehiculo,
  ubicarElVehiculo,
} from './pieza-del-vehiculo'

const viejo = disenoDe([
  seccion('extras', [celda('c')], { presentacion: 'avanzado' }),
  seccion('costos', [celda('neto')], { nivel_ver: 'costos', nivel_editar: 'costos' }),
  seccion('base', [celda('a'), celda('b')]),
])

describe('dónde va la tarjeta del vehículo', () => {
  it('va en una sección principal sin nivel de ver', () => {
    expect(admiteElVehiculo({ presentacion: 'principal' })).toBe(true)
    expect(admiteElVehiculo({ presentacion: 'principal', nivel_ver: 'todos' })).toBe(true)
    expect(motivoParaElVehiculo({ presentacion: 'principal' })).toBeNull()
    expect(motivoParaElVehiculo({ presentacion: 'avanzado' })).toBe(
      MOTIVO_DEL_VEHICULO_FUERA_DE_LUGAR,
    )
    expect(motivoParaElVehiculo({ presentacion: 'principal', nivel_ver: 'costos' })).toBe(
      MOTIVO_DEL_VEHICULO_FUERA_DE_LUGAR,
    )
  })

  it('un diseño de antes no la ubica (va suelta arriba); ubicarla la pone en el primer lugar libre de la primera que la admite, a todo el ancho', () => {
    expect(dondeVaElVehiculo(viejo)).toBeNull()
    const ubicado = ubicarElVehiculo(viejo)
    expect(dondeVaElVehiculo(ubicado)).toEqual({
      seccion: 'base',
      indice: 2,
      posicion: { columna: 1, fila: 3 },
    })
    expect(ubicado.secciones.find((s) => s.id === 'base')?.items[2]).toEqual({
      tipo: 'vehiculo',
      posicion: { columna: 1, fila: 3 },
    })
    expect(ubicarElVehiculo(ubicado)).toBe(ubicado)
  })

  it('sin una sección que la admita o con la hoja en el tope de piezas, el diseño queda igual', () => {
    const sinLugar = disenoDe([seccion('extras', [celda('a')], { presentacion: 'avanzado' })])
    expect(ubicarElVehiculo(sinLugar)).toBe(sinLugar)
    const lleno = disenoDe([
      seccion(
        'base',
        Array.from({ length: MAXIMO_DE_ITEMS_DEL_DISENO }, (_, i) => celda(`n${String(i)}`)),
      ),
    ])
    expect(ubicarElVehiculo(lleno)).toBe(lleno)
  })
})
