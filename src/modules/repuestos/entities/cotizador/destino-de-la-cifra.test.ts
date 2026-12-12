import { describe, expect, it } from 'vitest'

import {
  celdaEnTexto,
  deshacerDeLaAyuda,
  destinoDeLaCifra,
  type CeldaElegida,
  type OrigenDeLaCifra,
} from './destino-de-la-cifra'
import { lineaNueva, type LineaEditable } from './hoja-editable'

const A = '11111111-1111-4111-8111-111111111111'
const B = '22222222-2222-4222-8222-222222222222'
const lineas: LineaEditable[] = [
  { ...lineaNueva(A, 'importado'), descripcion: 'Filtro de aceite', logistica: '70.00' },
  lineaNueva(B, 'local'),
]
const CAJAS = ['20.00', '150.00']

const destino = (celda: CeldaElegida, origen: OrigenDeLaCifra, monto: string) =>
  destinoDeLaCifra({ celda, origen, monto, lineas, cajasDelSnapshot: CAJAS })

describe('dónde va una cifra de la ayuda', () => {
  it('un tramo va a la Logística de la línea, con el foco en la celda que sea', () => {
    expect(destino({ lineaId: A, campo: 'caja' }, 'tramo', '30')).toEqual({
      ok: true,
      lineaId: A,
      campo: 'logistica',
      valor: '30.00',
    })
    expect(destino({ lineaId: B, campo: 'cantidad' }, 'tramo', '600.00')).toMatchObject({
      campo: 'logistica',
      valor: '600.00',
    })
  })

  it('una caja del snapshot va a la Caja con el texto del snapshot: 150 es 150.00', () => {
    expect(destino({ lineaId: A, campo: 'costo' }, 'caja', '150')).toEqual({
      ok: true,
      lineaId: A,
      campo: 'caja',
      valor: '150.00',
    })
  })

  it('una cifra de la empresa va a la celda de monto elegida', () => {
    expect(destino({ lineaId: A, campo: 'costo' }, 'empresa', '900.5')).toMatchObject({
      campo: 'costo',
      valor: '900.50',
    })
    expect(destino({ lineaId: B, campo: 'logistica' }, 'empresa', '70')).toMatchObject({
      lineaId: B,
      campo: 'logistica',
      valor: '70.00',
    })
    expect(destino({ lineaId: A, campo: 'caja' }, 'empresa', '20')).toMatchObject({
      campo: 'caja',
      valor: '20.00',
    })
  })

  it('en Caja, un monto que no es una caja de la cotización no va', () => {
    expect(destino({ lineaId: A, campo: 'caja' }, 'empresa', '75.00')).toEqual({
      ok: false,
      motivo: 'cajaAjena',
    })
    expect(destino({ lineaId: A, campo: 'caja' }, 'caja', '40')).toEqual({
      ok: false,
      motivo: 'cajaAjena',
    })
  })

  it('«Sin caja» (0) no sale de la ayuda', () => {
    expect(destino({ lineaId: A, campo: 'caja' }, 'empresa', '0.00')).toEqual({
      ok: false,
      motivo: 'cajaAjena',
    })
  })

  it.each(['cantidad', 'descripcion'] as const)(
    'una cifra de la empresa en %s no va: no es de monto',
    (campo) => {
      expect(destino({ lineaId: A, campo }, 'empresa', '150.00')).toEqual({
        ok: false,
        motivo: 'noEsMonto',
      })
    },
  )

  it.each(['tramo', 'caja', 'empresa'] as const)('desde %s, en las notas no va', (origen) => {
    expect(destino('otra', origen, '150.00')).toEqual({ ok: false, motivo: 'noEsMonto' })
  })

  it('una línea quitada no recibe nada', () => {
    const quitada = '33333333-3333-4333-8333-333333333333'
    expect(destino({ lineaId: quitada, campo: 'costo' }, 'tramo', '30')).toEqual({
      ok: false,
      motivo: 'lineaQuitada',
    })
  })

  it('sin celda elegida no hay destino: se copia', () => {
    expect(destino(null, 'empresa', '70')).toEqual({ ok: false, motivo: 'sinCelda' })
  })
})

describe('deshacer lo que se puso desde la ayuda', () => {
  const uso = { lineaId: A, campo: 'logistica' as const, valor: '70.00', anterior: null }

  it('repone lo de antes si la celda sigue con lo puesto', () => {
    expect(deshacerDeLaAyuda(lineas, uso)).toEqual({
      ok: true,
      lineaId: A,
      campo: 'logistica',
      valor: null,
    })
  })

  it('si la persona ya cambió la celda o quitó la línea, no la pisa', () => {
    expect(deshacerDeLaAyuda(lineas, { ...uso, valor: '30.00' }).ok).toBe(false)
    expect(deshacerDeLaAyuda(lineas.slice(1), uso).ok).toBe(false)
  })
})

describe('la celda elegida, dicha para la persona', () => {
  it.each([
    [null, 'ninguna celda todavía'],
    ['otra', 'ninguna celda de monto'],
    [{ lineaId: A, campo: 'logistica' }, 'Logística de la línea «Filtro de aceite»'],
    [{ lineaId: B, campo: 'caja' }, 'Caja de la línea 2'],
    [{ lineaId: A, campo: 'cantidad' }, 'la línea «Filtro de aceite»'],
    [{ lineaId: '33333333-3333-4333-8333-333333333333', campo: 'costo' }, 'ninguna celda todavía'],
  ] as const)('%j → %s', (celda, texto) => {
    expect(celdaEnTexto(celda, lineas)).toBe(texto)
  })
})
