import { describe, expect, it } from 'vitest'
import { TIPOS_DE_CAMPO_DE_LEAD } from '@/shared/lib/campos'
import { valorDeMuestra } from './muestra-del-acomodo'

const OPCIONES = [
  { clave: 'a', etiqueta: 'A' },
  { clave: 'b', etiqueta: 'B' },
]

describe('valorDeMuestra', () => {
  it('cada tipo de campo de un lead se dibuja lleno', () => {
    for (const tipo of TIPOS_DE_CAMPO_DE_LEAD) {
      const valor = valorDeMuestra({ tipo, opciones: OPCIONES })
      expect(
        valor === '' || valor === null || (Array.isArray(valor) && valor.length === 0),
        tipo,
      ).toBe(false)
    }
  })

  it('las opciones eligen la primera; sin opciones, nada', () => {
    expect(valorDeMuestra({ tipo: 'opcion', opciones: OPCIONES })).toBe('a')
    expect(valorDeMuestra({ tipo: 'multi_opcion', opciones: OPCIONES })).toEqual(['a'])
    expect(valorDeMuestra({ tipo: 'opcion', opciones: [] })).toBe('')
  })
})
