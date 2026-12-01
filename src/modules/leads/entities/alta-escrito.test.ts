import { describe, expect, it } from 'vitest'
import { CLAVE_DEL_ALTA, hayAlgoEscritoEnElAlta } from './alta'

const ID = '4a1f5b0e-6f0a-4f6e-9a55-1b6e2a1f0c11'

describe('hayAlgoEscritoEnElAlta', () => {
  const vacio = {
    [CLAVE_DEL_ALTA.telefono]: '',
    [CLAVE_DEL_ALTA.nombre]: '',
    [CLAVE_DEL_ALTA.tipo]: 'p',
  }

  it('un alta recién abierta no tiene nada escrito', () => {
    expect(hayAlgoEscritoEnElAlta(vacio, [])).toBe(false)
  })

  it('el teléfono o el nombre bastan; los espacios no cuentan', () => {
    expect(hayAlgoEscritoEnElAlta({ ...vacio, [CLAVE_DEL_ALTA.telefono]: '7000' }, [])).toBe(true)
    expect(hayAlgoEscritoEnElAlta({ ...vacio, [CLAVE_DEL_ALTA.nombre]: 'Ana' }, [])).toBe(true)
    expect(hayAlgoEscritoEnElAlta({ ...vacio, [CLAVE_DEL_ALTA.nombre]: '   ' }, [])).toBe(false)
  })

  it('un teléfono extra escrito cuenta; una fila agregada y vacía no', () => {
    expect(hayAlgoEscritoEnElAlta(vacio, [{ id: ID, telefono: '7001' }])).toBe(true)
    expect(hayAlgoEscritoEnElAlta(vacio, [{ id: ID, telefono: '  ' }])).toBe(false)
  })

  it('cambiar el origen o el tipo solos no es un lead a medio hacer', () => {
    expect(hayAlgoEscritoEnElAlta({ ...vacio, [CLAVE_DEL_ALTA.tipo]: 'c' }, [])).toBe(false)
  })
})
