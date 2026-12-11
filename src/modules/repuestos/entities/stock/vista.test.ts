import { describe, expect, it } from 'vitest'
import {
  clienteDelStock,
  esVistaDeStock,
  haceCuantoEnStock,
  rutaDelStockDelItem,
  tipoYCondicionDelStock,
  vehiculoDelStock,
} from './vista'

const ID = '7f9c1d2e-3a4b-4c5d-8e6f-0123456789ab'
const PROYECTO = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d'

describe('la vista «Stock» de /repuestos', () => {
  it('sólo `stock` elige la vista; lo demás es «Proyectos»', () => {
    expect(esVistaDeStock('stock')).toBe(true)
    for (const otro of [null, undefined, '', 'proyectos', 'STOCK']) {
      expect(esVistaDeStock(otro)).toBe(false)
    }
  })

  it('la fila abre el ítem en la hoja de su proyecto con su panel de stock', () => {
    expect(rutaDelStockDelItem({ id: ID, proyectoId: PROYECTO })).toBe(
      `/repuestos/${PROYECTO}?panel=stock&item=${ID}`,
    )
  })

  it('el vehículo: título, el que no se ve, o el externo con su etiqueta', () => {
    const base = { vehiculoId: ID, vehiculoTitulo: 'Hilux 2019', vehiculoEtiqueta: null }
    expect(vehiculoDelStock(base)).toBe('Hilux 2019')
    expect(vehiculoDelStock({ ...base, vehiculoTitulo: null })).toBe('Vehículo que no puedes ver')
    expect(
      vehiculoDelStock({ vehiculoId: null, vehiculoTitulo: null, vehiculoEtiqueta: 'Moto' }),
    ).toBe('Externo · Moto')
    expect(
      vehiculoDelStock({ vehiculoId: null, vehiculoTitulo: null, vehiculoEtiqueta: null }),
    ).toBe('Externo')
  })
})

describe('lo que dice la tabla del stock', () => {
  it('el cliente: su nombre, «que no puedes ver» o nada', () => {
    expect(clienteDelStock({ clienteNombre: ' Rosa ', clienteOculto: false })).toBe('Rosa')
    expect(clienteDelStock({ clienteNombre: null, clienteOculto: true })).toBe(
      'Cliente que no puedes ver',
    )
    expect(clienteDelStock({ clienteNombre: '  ', clienteOculto: false })).toBeNull()
  })

  it('el tipo y la condición, juntos o uno solo', () => {
    expect(tipoYCondicionDelStock({ tipoPieza: 'Faro', condicion: 'Usado' })).toBe('Faro · Usado')
    expect(tipoYCondicionDelStock({ tipoPieza: null, condicion: 'Usado' })).toBe('Usado')
    expect(tipoYCondicionDelStock({ tipoPieza: null, condicion: null })).toBeNull()
  })

  it('cuánto lleva en stock, por días corridos', () => {
    const ahora = '2026-12-11T12:00:00.000Z'
    expect(haceCuantoEnStock('2026-12-11T01:00:00.000Z', ahora)).toBe('hoy')
    expect(haceCuantoEnStock('2026-12-10T10:00:00.000Z', ahora)).toBe('hace 1 día')
    expect(haceCuantoEnStock('2026-11-11T12:00:00.000Z', ahora)).toBe('hace 30 días')
    expect(haceCuantoEnStock('2026-12-12T12:00:00.000Z', ahora)).toBe('hoy')
  })
})
