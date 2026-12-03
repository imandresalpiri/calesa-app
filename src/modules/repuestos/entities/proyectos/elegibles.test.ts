import { describe, expect, it } from 'vitest'
import {
  datosDelVehiculo,
  marcaModeloAnio,
  motivoParaNoCrear,
  opcionTras,
  proyectosPorVehiculo,
  yaTieneProyecto,
  type VehiculoElegible,
} from './elegibles'

const ID = '11111111-1111-4111-8111-111111111111'
const VEHICULO = '22222222-2222-4222-8222-222222222222'

const hilux: VehiculoElegible = {
  id: VEHICULO,
  titulo: 'Toyota Hilux 2020',
  origenId: ID,
  marca: 'Toyota',
  modelo: 'Hilux',
  anio: 2020,
  vin: 'JT123',
  lote: '555',
  portadaRuta: null,
  cliente: null,
}

describe('la fila de un vehículo', () => {
  it('no repite lo que el título ya dice', () => {
    expect(marcaModeloAnio(hilux)).toBeNull()
    expect(marcaModeloAnio({ ...hilux, titulo: 'La roja' })).toBe('Toyota Hilux 2020')
    expect(marcaModeloAnio({ ...hilux, titulo: 'hilux', marca: null })).toBe('2020')
  })

  it('dice el VIN o, sin él, el lote, y el origen', () => {
    expect(datosDelVehiculo(hilux, 'Importado')).toBe('VIN JT123 · Importado')
    expect(datosDelVehiculo({ ...hilux, vin: null }, null)).toBe('Lote 555')
    expect(datosDelVehiculo({ ...hilux, vin: null, lote: null }, 'Local')).toBe('Local')
  })

  it('dice el proyecto que ya tiene', () => {
    expect(yaTieneProyecto({ id: ID, numero: 12 })).toBe('Ya tiene el proyecto N.º 12')
  })

  it('arma los proyectos por vehículo, o nada si la forma cambió', () => {
    expect(
      proyectosPorVehiculo([{ id: ID, numero: 12, vehiculo_id: VEHICULO }])?.get(VEHICULO),
    ).toEqual({ id: ID, numero: 12 })
    expect(proyectosPorVehiculo([{ id: ID }])).toBeNull()
  })
})

describe('por qué no se puede crear', () => {
  const vacio = { origen: 'vehiculo', vehiculoId: '', vehiculoEtiqueta: '' } as const

  it('de un vehículo falta elegirlo, y uno con proyecto no admite otro', () => {
    expect(motivoParaNoCrear(vacio, null)).toBe('Elige el vehículo para crear el proyecto.')
    const elegido = { ...vacio, vehiculoId: VEHICULO }
    expect(motivoParaNoCrear(elegido, null)).toBeNull()
    expect(motivoParaNoCrear(elegido, { id: ID, numero: 12 })).toBe(
      'Ese vehículo ya tiene el proyecto N.º 12.',
    )
  })

  it('externo falta escribir qué vehículo es', () => {
    const externo = { ...vacio, origen: 'externo' } as const
    expect(motivoParaNoCrear({ ...externo, vehiculoEtiqueta: '  ' }, null)).toBe(
      'Escribe qué vehículo es para crear el proyecto.',
    )
    expect(motivoParaNoCrear({ ...externo, vehiculoEtiqueta: 'Hilux' }, null)).toBeNull()
  })
})

describe('las flechas de la lista', () => {
  it('desde ninguna van a la primera o a la última, y dan la vuelta', () => {
    expect(opcionTras('ArrowDown', -1, 3)).toBe(0)
    expect(opcionTras('ArrowUp', -1, 3)).toBe(2)
    expect(opcionTras('ArrowDown', 2, 3)).toBe(0)
    expect(opcionTras('ArrowUp', 0, 3)).toBe(2)
    expect(opcionTras('ArrowDown', -1, 0)).toBe(-1)
  })
})
