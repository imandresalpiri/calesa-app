import { describe, expect, it } from 'vitest'

import {
  TOPE_DE_FILAS_DE_AYUDA,
  ayudaAbiertaAlEntrar,
  resumenDeLaTabla,
  tablaDeAyudaDesde,
  tablasDeAyudaDesde,
} from './ayuda'

const ID = '0b6f3f0e-4a4e-4c55-9d6c-2f7f2f9d1a01'
const fila = (orden: number, monto = '150.00', hasta: string | null = null) => ({
  texto: `Fila ${orden}`,
  monto,
  hasta,
  orden,
})
const leida = (filas: unknown[]) => ({
  id: ID,
  moneda: 'USD',
  titulo: 'Precio de repuesto en caja',
  orden: 0,
  activa: true,
  actualizado_en: '2026-12-11T23:12:13.123456+00:00',
  filas,
})

describe('las tablas de ayuda leídas', () => {
  it('quedan con los decimales como texto, la versión tal cual y las filas por su orden', () => {
    const tablas = tablasDeAyudaDesde([leida([fila(1, '900.00', '2500.00'), fila(0)])])
    expect(tablas).toEqual([
      {
        id: ID,
        moneda: 'USD',
        titulo: 'Precio de repuesto en caja',
        orden: 0,
        activa: true,
        actualizadoEn: '2026-12-11T23:12:13.123456+00:00',
        filas: [
          { texto: 'Fila 0', monto: '150.00', hasta: null },
          { texto: 'Fila 1', monto: '900.00', hasta: '2500.00' },
        ],
        hayMasFilas: false,
      },
    ])
  })

  it('con una fila de más que el tope, la corta y lo dice', () => {
    const filas = Array.from({ length: TOPE_DE_FILAS_DE_AYUDA + 1 }, (_, i) => fila(i))
    const [tabla] = tablasDeAyudaDesde([leida(filas)]) ?? []
    expect(tabla?.filas).toHaveLength(TOPE_DE_FILAS_DE_AYUDA)
    expect(tabla?.hayMasFilas).toBe(true)
  })

  it('la moneda llega recortada (`character(3)`)', () => {
    expect(tablaDeAyudaDesde({ ...leida([]), moneda: 'USD ' })?.moneda).toBe('USD')
  })

  it.each([
    ['un monto que no es decimal', leida([fila(0, '1e3')])],
    ['un monto negativo', leida([fila(0, '-1.00')])],
    ['sin filas', { ...leida([]), filas: undefined }],
    ['un id que no es uuid', { ...leida([]), id: 'x' }],
  ])('%s no tiene la forma: nulo', (_, dato) => {
    expect(tablasDeAyudaDesde([dato])).toBeNull()
    expect(tablaDeAyudaDesde(dato)).toBeNull()
  })
})

describe('el resumen de la tarjeta', () => {
  const filas = ['a', 'b', 'c', 'd', 'e'].map((texto) => ({ texto, monto: '1.00', hasta: null }))

  it('da las primeras filas y cuántas quedan', () => {
    const r = resumenDeLaTabla({ filas, hayMasFilas: false }, 3)
    expect(r.filas.map((f) => f.texto)).toEqual(['a', 'b', 'c'])
    expect(r.quedan).toBe(2)
  })

  it('con menos filas que las pedidas no quedan', () => {
    expect(resumenDeLaTabla({ filas: filas.slice(0, 2), hayMasFilas: false }, 3).quedan).toBe(0)
  })
})

describe('la ayuda abierta al entrar', () => {
  it.each([
    ['abierta', null, true],
    ['abierta', false, true],
    ['cerrada', true, false],
    [undefined, true, true],
    [undefined, false, false],
    [undefined, null, false],
    ['otra cosa', true, true],
  ] as const)('?ayuda=%s con la preferencia %s → %s', (parametro, preferida, abierta) => {
    expect(ayudaAbiertaAlEntrar(parametro, preferida)).toBe(abierta)
  })
})
