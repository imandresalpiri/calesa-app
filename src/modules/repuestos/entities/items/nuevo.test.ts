import { describe, expect, it } from 'vitest'
import { validarItemNuevo } from './nuevo'

describe('validarItemNuevo', () => {
  it('la descripción sola', () => {
    expect(validarItemNuevo({ descripcion: '  Faro  ' })).toEqual({
      ok: true,
      datos: { descripcion: 'Faro' },
    })
  })
  it('con cantidad y precio, el precio lleva su moneda', () => {
    expect(
      validarItemNuevo({ descripcion: 'Faro', cantidad: 2, precioCliente: 15.5, moneda: 'USD' }),
    ).toEqual({
      ok: true,
      datos: { descripcion: 'Faro', cantidad: 2, precio_cliente: 15.5, moneda: 'USD' },
    })
  })
  it('lo que no pasa se dice junto a su columna', () => {
    expect(validarItemNuevo({ descripcion: ' ' })).toMatchObject({
      ok: false,
      columna: 'descripcion',
    })
    expect(validarItemNuevo({ descripcion: 'x', cantidad: 0 })).toMatchObject({
      ok: false,
      columna: 'cantidad',
    })
    expect(validarItemNuevo({ descripcion: 'x', precioCliente: -3 })).toMatchObject({
      ok: false,
      columna: 'precio_cliente',
    })
  })
})

describe('validarItemNuevo con datos de catálogo', () => {
  const ID = '7f9c1d2e-3a4b-4c5d-8e6f-0123456789ab'
  it('los ids de catálogo van a su columna', () => {
    expect(
      validarItemNuevo({
        descripcion: 'Faro',
        tipoPiezaId: ID,
        condicionId: ID,
        paisOrigenId: ID,
        modoTransporteId: ID,
      }),
    ).toEqual({
      ok: true,
      datos: {
        descripcion: 'Faro',
        tipo_pieza_id: ID,
        condicion_id: ID,
        pais_origen_id: ID,
        modo_transporte_id: ID,
      },
    })
  })
  it('un id que no es guid se rechaza junto a su columna', () => {
    expect(validarItemNuevo({ descripcion: 'x', paisOrigenId: 'x' })).toMatchObject({
      ok: false,
      columna: 'pais_origen_id',
    })
  })
})
