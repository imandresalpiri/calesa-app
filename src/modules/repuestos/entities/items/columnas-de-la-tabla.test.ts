import { describe, expect, it } from 'vitest'
import { columnasDeLaTabla } from './columnas-de-la-tabla'

describe('columnasDeLaTabla', () => {
  it('con costos, las dieciséis de la hoja «Pedidos» en su orden', () => {
    expect(columnasDeLaTabla(true).map((c) => c.titulo)).toEqual([
      'Repuesto',
      'Precio',
      'Tracking',
      'Estado',
      'Fecha de pedido',
      'Taller',
      'Bodega',
      'Proveedor',
      'Vía',
      'Contenedor',
      'Salida',
      'Llegada estimada',
      'Llegada del vehículo',
      'Vencimiento AP',
      'N.º de orden',
      'Observaciones',
    ])
  })

  it('sin costos la columna del proveedor no existe', () => {
    const titulos = columnasDeLaTabla(false).map((c) => c.titulo)
    expect(titulos).toHaveLength(15)
    expect(titulos).not.toContain('Proveedor')
  })
})
