import { describe, expect, it } from 'vitest'

import { TOPE_DE_FILAS_DE_AYUDA } from './ayuda'
import { leerDecimal, type CampoDecimal } from './configuracion'
import {
  DEMASIADAS_FILAS,
  FALTA_EL_TEXTO,
  FALTA_EL_TITULO,
  FALTA_LA_MONEDA,
  HASTA_MAYOR_QUE_EL_MONTO,
  borradorNuevo,
  campoDelBorrador,
  claveNuevaDeFila,
  moverFila,
  paraEditarLaTabla,
  validarTablaDeAyuda,
  type BorradorDeTablaDeAyuda,
} from './formulario-de-ayuda'

const BO = 'es-BO'
const leerBO = (texto: string, campo: CampoDecimal) => leerDecimal(texto, campo, BO)

const conFilas = (filas: [string, string, string][]): BorradorDeTablaDeAyuda => ({
  titulo: '  Chaperío ',
  moneda: 'USD',
  activa: true,
  filas: filas.map(([texto, monto, hasta], i) => ({ clave: `f${i}`, texto, monto, hasta })),
})

describe('validar una tabla de ayuda', () => {
  it('lee los montos con el locale y los deja canónicos; «Hasta» vacío es una cifra sola', () => {
    const leido = validarTablaDeAyuda(
      conFilas([
        ['Parachoque del./tras.', '150', ''],
        ['Chaperío', '900', '2.500,5'],
      ]),
      leerBO,
    )
    expect(leido).toEqual({
      ok: true,
      datos: {
        titulo: 'Chaperío',
        moneda: 'USD',
        activa: true,
        filas: [
          { texto: 'Parachoque del./tras.', monto: '150.00', hasta: null },
          { texto: 'Chaperío', monto: '900.00', hasta: '2500.50' },
        ],
      },
      indices: [0, 1],
    })
  })

  it('descarta las filas vacías del todo y dice de qué fila del borrador salió cada una', () => {
    const leido = validarTablaDeAyuda(
      conFilas([
        ['', '', ''],
        ['Fender LH/RH', '100', ''],
        ['  ', ' ', ''],
        ['Capó', '0', ''],
      ]),
      leerBO,
    )
    expect(leido.ok && leido.indices).toEqual([1, 3])
    expect(leido.ok && leido.datos.filas.map((f) => f.monto)).toEqual(['100.00', '0.00'])
  })

  it('cada error va a su campo, con la fila del borrador', () => {
    const leido = validarTablaDeAyuda(
      {
        ...conFilas([
          ['', '', ''],
          ['', '100', ''],
          ['Puerta', '-1', ''],
          ['Chaperío', '900', '900'],
        ]),
        titulo: ' ',
        moneda: '',
      },
      leerBO,
    )
    expect(leido.ok).toBe(false)
    if (leido.ok) return
    expect(leido.errores).toMatchObject({
      titulo: FALTA_EL_TITULO,
      moneda: FALTA_LA_MONEDA,
      'filas.1.texto': FALTA_EL_TEXTO,
      'filas.3.hasta': HASTA_MAYOR_QUE_EL_MONTO,
    })
    expect(leido.errores['filas.2.monto']).toMatch(/cero o mayor/)
    expect(Object.keys(leido.errores)).not.toContain('filas.0.texto')
  })

  it('un título o un texto largos no pasan', () => {
    const leido = validarTablaDeAyuda(
      { ...conFilas([['x'.repeat(121), '1', '']]), titulo: 't'.repeat(81) },
      leerBO,
    )
    expect(!leido.ok && Object.keys(leido.errores).sort()).toEqual(['filas.0.texto', 'titulo'])
  })

  it(`más de ${TOPE_DE_FILAS_DE_AYUDA} filas con algo escrito no pasan`, () => {
    const filas = Array.from(
      { length: TOPE_DE_FILAS_DE_AYUDA + 1 },
      (_, i): [string, string, string] => [`Fila ${i}`, '1', ''],
    )
    const leido = validarTablaDeAyuda(conFilas(filas), leerBO)
    expect(!leido.ok && leido.errores['filas']).toBe(DEMASIADAS_FILAS)
  })

  it('una tabla sin filas vale: se llena después', () => {
    expect(validarTablaDeAyuda(conFilas([]), leerBO).ok).toBe(true)
  })
})

describe('el campo que nombra la base vuelve a su fila del borrador', () => {
  it.each([
    ['filas.0.monto', [2, 5], 'filas.2.monto'],
    ['filas.1.hasta', [2, 5], 'filas.5.hasta'],
    ['filas.7.texto', [2, 5], 'filas'],
    ['titulo', [2, 5], 'titulo'],
    ['filas', [], 'filas'],
  ])('%s con %j → %s', (campo, indices, esperado) => {
    expect(campoDelBorrador(campo, indices)).toBe(esperado)
  })
})

describe('el borrador', () => {
  it('nuevo: activo, en la moneda dada y con una fila vacía', () => {
    expect(borradorNuevo('BOB')).toEqual({
      titulo: '',
      moneda: 'BOB',
      activa: true,
      filas: [{ clave: 'f0', texto: '', monto: '', hasta: '' }],
    })
  })

  it('para editar: los decimales con el separador del locale y «Hasta» nulo vacío', () => {
    const borrador = paraEditarLaTabla(
      {
        titulo: 'Chaperío',
        moneda: 'USD',
        activa: false,
        filas: [{ texto: 'Chaperío', monto: '900.00', hasta: '2500.50' }],
      },
      BO,
    )
    expect(borrador.filas).toEqual([
      { clave: 'f0', texto: 'Chaperío', monto: '900,00', hasta: '2500,50' },
    ])
    expect(borrador.activa).toBe(false)
  })

  it('la clave de una fila nueva no repite ninguna', () => {
    expect(claveNuevaDeFila([{ clave: 'f0' }, { clave: 'f4' }, { clave: 'f2' }])).toBe('f5')
    expect(claveNuevaDeFila([])).toBe('f0')
  })
})

describe('mover una fila', () => {
  it('cambia de lugar con la vecina', () => {
    expect(moverFila(['a', 'b', 'c'], 1, 'arriba')).toEqual(['b', 'a', 'c'])
    expect(moverFila(['a', 'b', 'c'], 1, 'abajo')).toEqual(['a', 'c', 'b'])
  })

  it('en el borde queda igual', () => {
    expect(moverFila(['a', 'b'], 0, 'arriba')).toEqual(['a', 'b'])
    expect(moverFila(['a', 'b'], 1, 'abajo')).toEqual(['a', 'b'])
  })
})
