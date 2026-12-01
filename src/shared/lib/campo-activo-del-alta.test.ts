import { describe, expect, it } from 'vitest'
import { CAMPO_ACTIVO_DE_FABRICA, esClaveDeCampo } from './campo-activo-del-alta'

describe('esClaveDeCampo', () => {
  it('admite la forma del check: minúscula al principio, minúsculas, dígitos y guion bajo, de 2 a 41', () => {
    expect(esClaveDeCampo(CAMPO_ACTIVO_DE_FABRICA)).toBe(true)
    expect(esClaveDeCampo('nombre')).toBe(true)
    expect(esClaveDeCampo('c_edad_2')).toBe(true)
    expect(esClaveDeCampo(`a${'b'.repeat(40)}`)).toBe(true)
  })

  it('rechaza lo demás, como la base', () => {
    expect(esClaveDeCampo('a')).toBe(false)
    expect(esClaveDeCampo(`a${'b'.repeat(41)}`)).toBe(false)
    expect(esClaveDeCampo('X Y')).toBe(false)
    expect(esClaveDeCampo('Nombre')).toBe(false)
    expect(esClaveDeCampo('1nombre')).toBe(false)
    expect(esClaveDeCampo('atributos.notas')).toBe(false)
    expect(esClaveDeCampo('')).toBe(false)
    expect(esClaveDeCampo(null)).toBe(false)
    expect(esClaveDeCampo(3)).toBe(false)
  })
})
