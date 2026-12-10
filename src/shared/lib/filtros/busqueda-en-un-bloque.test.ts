import { describe, expect, it } from 'vitest'
import {
  LARGO_DE_BUSQUEDA_EN_UN_BLOQUE,
  esCorto,
  esquemaDelTermino,
  terminoDelBloque,
  textoDeLaLectura,
} from './busqueda-en-un-bloque'

describe('terminoDelBloque', () => {
  it('no busca con menos de 2 caracteres, sin contar los espacios de los lados', () => {
    expect(terminoDelBloque(null)).toBeNull()
    expect(terminoDelBloque('')).toBeNull()
    expect(terminoDelBloque('  a  ')).toBeNull()
    expect(terminoDelBloque(' ab ')).toBe('ab')
  })

  it('corta a 60 caracteres, como `_patron_de_la_ficha()`', () => {
    const largo = 'x'.repeat(LARGO_DE_BUSQUEDA_EN_UN_BLOQUE + 10)
    expect(terminoDelBloque(largo)).toHaveLength(LARGO_DE_BUSQUEDA_EN_UN_BLOQUE)
  })

  it('cuenta letras, no unidades de UTF-16', () => {
    expect(terminoDelBloque('🚗')).toBeNull()
    expect(terminoDelBloque('🚗🚙')).toBe('🚗🚙')
  })
})

describe('esCorto', () => {
  it('sólo con algo escrito que no alcanza', () => {
    expect(esCorto('')).toBe(false)
    expect(esCorto('  ')).toBe(false)
    expect(esCorto('a')).toBe(true)
    expect(esCorto('ab')).toBe(false)
  })
})

describe('esquemaDelTermino', () => {
  it('pide de 2 a 60 caracteres', () => {
    expect(esquemaDelTermino.safeParse('a').success).toBe(false)
    expect(esquemaDelTermino.safeParse(' ab ').data).toBe('ab')
    expect(esquemaDelTermino.safeParse('x'.repeat(61)).success).toBe(false)
  })

  it('cuenta letras, como `terminoDelBloque()`: 60 emoji valen y uno solo no alcanza', () => {
    expect(esquemaDelTermino.safeParse('🚗'.repeat(60)).success).toBe(true)
    expect(esquemaDelTermino.safeParse('🚗'.repeat(61)).success).toBe(false)
    expect(esquemaDelTermino.safeParse('🚗').success).toBe(false)
  })
})

describe('textoDeLaLectura', () => {
  it('sin término no manda nada; con él, el término; uno que no vale no se lee', () => {
    expect(textoDeLaLectura(null)).toEqual({})
    expect(textoDeLaLectura(undefined)).toEqual({})
    expect(textoDeLaLectura(' ñandú ')).toEqual({ p_texto: 'ñandú' })
    expect(textoDeLaLectura('a')).toBeNull()
  })
})
