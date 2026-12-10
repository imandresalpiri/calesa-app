import { describe, expect, it } from 'vitest'
import {
  MENSAJE_DEL_MOTIVO_DE_QUITAR,
  MOTIVO_MAXIMO_DE_QUITAR,
  causaDeQuitar,
  esquemaDelMotivoDeQuitar,
} from './quitar'

describe('causaDeQuitar', () => {
  it('sólo un 22023 con una causa conocida trae causa', () => {
    expect(causaDeQuitar({ code: '22023', hint: 'no_es_final' })).toBe('no_es_final')
    expect(causaDeQuitar({ code: '22023', hint: 'motivo' })).toBe('motivo')
    expect(causaDeQuitar({ code: '22023', hint: 'otra' })).toBeNull()
    expect(causaDeQuitar({ code: '22023', hint: null })).toBeNull()
    expect(causaDeQuitar({ code: '42501', hint: 'motivo' })).toBeNull()
    expect(causaDeQuitar({})).toBeNull()
  })
})

describe('esquemaDelMotivoDeQuitar', () => {
  it('pide de 1 a 500 caracteres sin los espacios de los lados, con el texto de la base', () => {
    expect(esquemaDelMotivoDeQuitar.parse('  Se cayó la venta  ')).toBe('Se cayó la venta')
    expect(esquemaDelMotivoDeQuitar.safeParse('x'.repeat(MOTIVO_MAXIMO_DE_QUITAR)).success).toBe(
      true,
    )
    for (const malo of ['   ', 'x'.repeat(MOTIVO_MAXIMO_DE_QUITAR + 1)]) {
      const r = esquemaDelMotivoDeQuitar.safeParse(malo)
      expect(r.success).toBe(false)
      expect(r.error?.issues[0]?.message).toBe(MENSAJE_DEL_MOTIVO_DE_QUITAR)
    }
  })
})
