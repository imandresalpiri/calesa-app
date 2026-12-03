import { describe, expect, it } from 'vitest'
import {
  masRecientes,
  paraElegirDeLaTabla,
  paraElegirDelInventario,
  type VehiculoParaElegir,
} from './para-elegir'

const ID = '11111111-1111-4111-8111-111111111111'
const ORIGEN = '22222222-2222-4222-8222-222222222222'

const fila = {
  id: ID,
  origen_id: ORIGEN,
  titulo: 'Toyota Hilux 2020',
  marca: 'Toyota',
  modelo: 'Hilux',
  anio: 2020,
  vin: null,
  lote: '123',
  lead_id: null,
  creado_en: '2026-12-01T10:00:00.5+00:00',
}

const vehiculo = (id: string, creadoEn: string): VehiculoParaElegir => ({
  id,
  origenId: ORIGEN,
  titulo: id,
  marca: null,
  modelo: null,
  anio: null,
  vin: null,
  lote: null,
  leadId: null,
  creadoEn,
  portadaRuta: null,
})

describe('vehículos para elegir', () => {
  it('lee la portada de la función del inventario y de la tabla', () => {
    expect(paraElegirDelInventario([{ ...fila, portada_ruta: 'a.webp' }])?.[0]).toMatchObject({
      origenId: ORIGEN,
      lote: '123',
      portadaRuta: 'a.webp',
    })
    expect(
      paraElegirDeLaTabla([{ ...fila, vehiculos_imagenes: [{ ruta_miniatura: 'b.webp' }] }])?.[0]
        ?.portadaRuta,
    ).toBe('b.webp')
    expect(paraElegirDeLaTabla([{ ...fila, vehiculos_imagenes: [] }])?.[0]?.portadaRuta).toBeNull()
  })

  it('una fila con otra forma no se lee a medias', () => {
    expect(paraElegirDelInventario([{ ...fila, id: 'x', portada_ruta: null }])).toBeNull()
    expect(paraElegirDeLaTabla([fila])).toBeNull()
  })

  it('junta los orígenes de lo más nuevo a lo más viejo, con microsegundos, y corta en el tope', () => {
    const uno = [
      vehiculo('c', '2026-12-01T10:00:00.5+00:00'),
      vehiculo('a', '2026-12-01T10:00:00+00:00'),
    ]
    const otro = [vehiculo('b', '2026-12-01T10:00:00.123456+00:00')]
    expect(masRecientes([uno, otro], 3)).toMatchObject({ hayMas: false })
    expect(masRecientes([uno, otro], 3).filas.map((v) => v.id)).toEqual(['c', 'b', 'a'])
    expect(masRecientes([uno, otro], 2)).toMatchObject({ hayMas: true })
    expect(masRecientes([uno, otro], 2).filas.map((v) => v.id)).toEqual(['c', 'b'])
    expect(masRecientes([], 2)).toEqual({ filas: [], hayMas: false })
  })
})
