import { describe, expect, it } from 'vitest'
import { hojaDesde, nodoDelItemDeHoja } from './hoja'
import { crudaDeLaHoja } from './hoja-de-prueba.soporte'

describe('hojaDesde: la tarjeta del vehículo como pieza', () => {
  it('lee el ítem vehiculo con su aspecto y sin nodo: lo que muestra lo pone la pantalla', () => {
    const cruda = crudaDeLaHoja()
    const [seccion] = cruda.secciones
    if (!seccion) throw new Error('sin sección')
    const vehiculo = { tipo: 'vehiculo', ancho: 6, alineacion: 'abajo' }
    const leida = hojaDesde(
      { ...cruda, secciones: [{ ...seccion, items: [vehiculo, ...seccion.items] }] },
      { live: false },
    )
    if (leida?.estado !== 'lista') throw new Error('no se leyó')
    const [primero] = leida.secciones[0]?.items ?? []
    expect(primero).toStrictEqual({ tipo: 'vehiculo', ancho: 6, alineacion: 'abajo' })
    expect(primero && nodoDelItemDeHoja(primero)).toBeNull()
  })
})
