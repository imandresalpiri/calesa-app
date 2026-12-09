import { describe, expect, it } from 'vitest'
import {
  cotizacionDelItemDesde,
  PIDE_LA_COTIZACION,
  PIDE_VER_LA_COTIZACION,
  renglonDeLaCotizacion,
} from './cotizacion-del-item'

const ID = '11111111-1111-4111-8111-111111111111'
const leida = (estado: 'borrador' | 'aceptada' | null) => ({
  tipo: 'leida' as const,
  cotizacion: estado === null ? null : { id: ID, numero: 12, estado },
})
const puede = { puedeCotizar: true, soloLectura: false }

describe('cotizacionDelItemDesde', () => {
  it('toma la primera; sin filas, ninguna; una forma rara no se cree', () => {
    const fila = { id: ID, numero: 3, estado: 'aceptada' }
    expect(cotizacionDelItemDesde([fila])).toEqual(fila)
    expect(cotizacionDelItemDesde([])).toBeNull()
    expect(cotizacionDelItemDesde([{ ...fila, estado: 'anulada' }])).toBeUndefined()
  })
})

describe('renglonDeLaCotizacion', () => {
  it('sin cotización: «Por cotizar» con «Nueva cotización» sólo a quien cotiza', () => {
    expect(renglonDeLaCotizacion(leida(null), puede)).toEqual({
      estado: 'Por cotizar',
      accion: { tipo: 'nueva' },
      pedir: null,
    })
    expect(renglonDeLaCotizacion(leida(null), { ...puede, puedeCotizar: false })).toEqual({
      estado: 'Por cotizar',
      accion: null,
      pedir: PIDE_LA_COTIZACION,
    })
  })

  it('de sólo lectura no ofrece una nueva ni dice a quién pedirla', () => {
    for (const puedeCotizar of [true, false]) {
      expect(renglonDeLaCotizacion(leida(null), { puedeCotizar, soloLectura: true })).toEqual({
        estado: 'Por cotizar',
        accion: null,
        pedir: null,
      })
    }
  })

  it('en un borrador o aceptada, «Ver cotización #N», también de sólo lectura', () => {
    const ver = { tipo: 'ver', id: ID, texto: 'Ver cotización #12' }
    expect(renglonDeLaCotizacion(leida('borrador'), puede)).toEqual({
      estado: 'Cotizado en #12',
      accion: ver,
      pedir: null,
    })
    expect(renglonDeLaCotizacion(leida('aceptada'), { ...puede, soloLectura: true })).toEqual({
      estado: 'Aceptada',
      accion: ver,
      pedir: null,
    })
  })

  it('quien la lee sin cotizar ve cuál es, sin botón', () => {
    expect(renglonDeLaCotizacion(leida('aceptada'), { ...puede, puedeCotizar: false })).toEqual({
      estado: 'Aceptada en #12',
      accion: null,
      pedir: PIDE_VER_LA_COTIZACION,
    })
  })

  it('sin acceso no dice «Por cotizar» (no se sabe); un fallo se reintenta', () => {
    expect(renglonDeLaCotizacion({ tipo: 'sin_acceso' }, puede).estado).not.toBe('Por cotizar')
    expect(renglonDeLaCotizacion({ tipo: 'error' }, puede).accion).toEqual({ tipo: 'reintentar' })
  })
})
