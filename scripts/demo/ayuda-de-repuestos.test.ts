import { describe, expect, it } from 'vitest'
import {
  LARGO_DEL_TEXTO_DE_AYUDA,
  LARGO_DEL_TITULO_DE_AYUDA,
  TOPE_DE_FILAS_DE_AYUDA,
  TOPE_DE_TABLAS_DE_AYUDA,
} from '@/modules/repuestos/entities/cotizador/ayuda'
import {
  CAJAS_DE_DEMO,
  TRAMOS_DE_DEMO,
  resumenDeLaAyuda,
  tablasDeAyudaDeDemo,
} from './ayuda-de-repuestos.mjs'

describe('la ayuda al cotizar repuestos de la demo', () => {
  it('los tramos van de 0 a 6001 sin huecos ni solapes, como `[desde, hasta)`', () => {
    expect(TRAMOS_DE_DEMO[0]?.costoMin).toBe(0)
    expect(TRAMOS_DE_DEMO.at(-1)?.costoMax).toBe(6001)
    TRAMOS_DE_DEMO.forEach((t, i) => {
      expect(t.costoMax).toBeGreaterThan(t.costoMin)
      expect(t.monto).toBeGreaterThan(0)
      if (i > 0) expect(t.costoMin).toBe(TRAMOS_DE_DEMO[i - 1]?.costoMax)
    })
  })

  it('las cajas no se repiten', () => {
    expect(new Set(CAJAS_DE_DEMO).size).toBe(CAJAS_DE_DEMO.length)
  })

  it('«Precio de repuesto en caja» trae sus 22 filas con montos mayores que cero; «Chaperío», su rango', () => {
    const [enCaja, chaperio] = tablasDeAyudaDeDemo()
    expect(enCaja?.titulo).toBe('Precio de repuesto en caja')
    expect(enCaja?.filas).toHaveLength(22)
    for (const f of enCaja?.filas ?? []) expect(Number(f.monto)).toBeGreaterThan(0)
    expect(chaperio?.filas).toEqual([{ texto: 'Chaperío', monto: '900', hasta: '2500' }])
  })

  it('todo cabe en los topes de la base y los ids son fijos y distintos', () => {
    const tablas = tablasDeAyudaDeDemo()
    expect(tablas.length).toBeLessThanOrEqual(TOPE_DE_TABLAS_DE_AYUDA)
    for (const t of tablas) {
      expect(t.titulo.length).toBeLessThanOrEqual(LARGO_DEL_TITULO_DE_AYUDA)
      expect(t.filas.length).toBeLessThanOrEqual(TOPE_DE_FILAS_DE_AYUDA)
      for (const f of t.filas) expect(f.texto.length).toBeLessThanOrEqual(LARGO_DEL_TEXTO_DE_AYUDA)
    }
    expect(new Set(tablas.map((t) => t.id)).size).toBe(tablas.length)
    expect(tablasDeAyudaDeDemo().map((t) => t.id)).toEqual(tablas.map((t) => t.id))
  })

  it('el resumen dice lo sembrado, o por qué no se sembró', () => {
    const base = {
      sinMoneda: false,
      configuracion: false,
      tramos: 0,
      cajas: 0,
      tablas: 0,
      yaEstaban: 2,
    }
    expect(resumenDeLaAyuda({ ...base, sinMoneda: true })).toBe(
      'ayuda al cotizar repuestos: no se siembra (USD no está activa)',
    )
    expect(
      resumenDeLaAyuda({
        ...base,
        configuracion: true,
        tramos: 10,
        cajas: 7,
        tablas: 2,
        yaEstaban: 0,
      }),
    ).toBe(
      'ayuda al cotizar repuestos: tablas de ayuda: 2 nuevas, 0 ya estaban; tramos USD: 10 nuevos; cajas USD nuevas: 7; configuración inicial (factor 1,15)',
    )
    expect(resumenDeLaAyuda(base)).toContain('tramos USD: ya había')
  })
})
