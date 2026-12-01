import { describe, expect, it } from 'vitest'
import {
  esquemaAyuda,
  esquemaBloques,
  esquemaFilaOculta,
  MAXIMO_DE_COLUMNAS_EN_LA_AYUDA,
  MAXIMO_DE_COLUMNAS_OCULTAS_EN_EL_LIVE,
  MAXIMO_DE_FILAS_OCULTAS_EN_EL_LIVE,
  MAXIMO_DEL_TITULO_DE_LA_AYUDA,
  MAXIMO_DEL_TITULO_EN_EL_LIVE,
  MAXIMO_DEL_VALOR_DE_UNA_FILA_OCULTA,
} from './esquema-de-la-ayuda'

const pasa = (bloques: unknown[]) => esquemaBloques.safeParse(bloques).success
const tabla = (extra: Record<string, unknown> = {}) => ({
  tipo: 'tabla',
  tabla: 'fletes',
  ...extra,
})
const filas = (n: number) => Array.from({ length: n }, (_, i) => ({ n: i }))

describe('esquemaBloques: lo que la ayuda esconde en el Modo Live (espejo de D111–D114)', () => {
  it('un título, un texto o unos enlaces se ocultan sólo con true; una tabla no se oculta entera', () => {
    const enlaces = { tipo: 'enlaces', enlaces: [{ titulo: 'C', url: 'https://www.copart.com/' }] }
    expect(pasa([{ tipo: 'titulo', texto: 'T', oculto_en_live: true }])).toBe(true)
    expect(pasa([{ tipo: 'texto', texto: 'x', oculto_en_live: true }])).toBe(true)
    expect(pasa([{ ...enlaces, oculto_en_live: true }])).toBe(true)
    expect(pasa([{ tipo: 'titulo', texto: 'T', oculto_en_live: false }])).toBe(false)
    expect(pasa([{ tipo: 'texto', texto: 'x', oculto_en_live: 'si' }])).toBe(false)
    expect(pasa([tabla({ oculto_en_live: true })])).toBe(false)
  })

  it('las columnas ocultas: de 1 al tope de columnas, ids, sin repetir', () => {
    expect(MAXIMO_DE_COLUMNAS_OCULTAS_EN_EL_LIVE).toBe(MAXIMO_DE_COLUMNAS_EN_LA_AYUDA)
    const cols = (n: number) => Array.from({ length: n }, (_, i) => `c${String(i)}`)
    expect(pasa([tabla({ columnas_ocultas_en_live: ['oficina'] })])).toBe(true)
    expect(
      pasa([tabla({ columnas_ocultas_en_live: cols(MAXIMO_DE_COLUMNAS_OCULTAS_EN_EL_LIVE) })]),
    ).toBe(true)
    expect(
      pasa([tabla({ columnas_ocultas_en_live: cols(MAXIMO_DE_COLUMNAS_OCULTAS_EN_EL_LIVE + 1) })]),
    ).toBe(false)
    expect(pasa([tabla({ columnas_ocultas_en_live: [] })])).toBe(false)
    expect(pasa([tabla({ columnas_ocultas_en_live: ['Oficina'] })])).toBe(false)
    const r = esquemaBloques.safeParse([
      tabla({ columnas_ocultas_en_live: ['oficina', 'oficina'] }),
    ])
    expect(r.success ? [] : r.error.issues.map((i) => [i.message, i.path])).toEqual([
      ['Una columna repetida.', [0, 'columnas_ocultas_en_live']],
    ])
  })

  it('las filas ocultas: de 1 a 500, cada una sus valores (textos de hasta 200, números o sí/no; hasta 20 columnas)', () => {
    expect(
      pasa([tabla({ filas_ocultas_en_live: filas(MAXIMO_DE_FILAS_OCULTAS_EN_EL_LIVE) })]),
    ).toBe(true)
    expect(
      pasa([tabla({ filas_ocultas_en_live: filas(MAXIMO_DE_FILAS_OCULTAS_EN_EL_LIVE + 1) })]),
    ).toBe(false)
    expect(pasa([tabla({ filas_ocultas_en_live: [] })])).toBe(false)
    expect(pasa([tabla({ filas_ocultas_en_live: [{ destino: 'lpz' }] })])).toBe(true)
    expect(pasa([tabla({ filas_ocultas_en_live: { destino: 'lpz' } })])).toBe(false)
  })

  it('el título del Live, como el de un bloque', () => {
    expect(MAXIMO_DEL_TITULO_EN_EL_LIVE).toBe(MAXIMO_DEL_TITULO_DE_LA_AYUDA)
    expect(pasa([tabla({ titulo_en_live: 'Fletes' })])).toBe(true)
    expect(pasa([tabla({ titulo_en_live: 't'.repeat(MAXIMO_DEL_TITULO_EN_EL_LIVE + 1) })])).toBe(
      false,
    )
    expect(pasa([tabla({ titulo_en_live: '' })])).toBe(false)
  })

  it('la ayuda de antes no lleva nada del Live', () => {
    expect(esquemaAyuda.safeParse({ tabla: 'fletes', titulo_en_live: 'x' }).success).toBe(false)
  })
})

describe('esquemaFilaOculta', () => {
  it('acepta lo que guarda una fila y rechaza nulos, listas, claves que no son ids y textos largos', () => {
    const ok = (f: unknown) => esquemaFilaOculta.safeParse(f).success
    expect(ok({ destino: 'lpz', cliente: 110.5, vigente: true })).toBe(true)
    expect(ok({ destino: 'x'.repeat(MAXIMO_DEL_VALOR_DE_UNA_FILA_OCULTA) })).toBe(true)
    expect(ok({ destino: 'x'.repeat(MAXIMO_DEL_VALOR_DE_UNA_FILA_OCULTA + 1) })).toBe(false)
    expect(ok({ destino: null })).toBe(false)
    expect(ok({ destino: ['lpz'] })).toBe(false)
    expect(ok({ Destino: 'lpz' })).toBe(false)
    expect(
      ok(
        Object.fromEntries(
          Array.from({ length: MAXIMO_DE_COLUMNAS_EN_LA_AYUDA }, (_, i) => [`c${String(i)}`, i]),
        ),
      ),
    ).toBe(true)
    expect(
      ok(
        Object.fromEntries(
          Array.from({ length: MAXIMO_DE_COLUMNAS_EN_LA_AYUDA + 1 }, (_, i) => [
            `c${String(i)}`,
            i,
          ]),
        ),
      ),
    ).toBe(false)
  })
})
