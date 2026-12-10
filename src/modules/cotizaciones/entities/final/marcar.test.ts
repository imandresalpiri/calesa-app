import { describe, expect, it } from 'vitest'
import { causaDeMarcar } from './marcar'

describe('causaDeMarcar', () => {
  it('un 22023 con el campo en hint es su causa', () => {
    expect(causaDeMarcar({ code: '22023', hint: 'lead' })).toBe('lead')
    expect(causaDeMarcar({ code: '22023', hint: 'vehiculo' })).toBe('vehiculo')
    expect(causaDeMarcar({ code: '22023', hint: 'ya_tiene' })).toBe('ya_tiene')
  })

  it('lo elegido que dejó de verse (42501) marca su campo', () => {
    expect(causaDeMarcar({ code: '42501', hint: 'lead' })).toBe('lead')
    expect(causaDeMarcar({ code: '42501', hint: 'vehiculo' })).toBe('vehiculo')
    expect(causaDeMarcar({ code: '42501', hint: 'ya_tiene' })).toBeNull()
    expect(causaDeMarcar({ code: '42501' })).toBeNull()
  })

  it('otro hint u otro código no es una causa de completar', () => {
    expect(causaDeMarcar({ code: '22023', hint: 'titulo' })).toBeNull()
    expect(causaDeMarcar({ code: '22023', hint: null })).toBeNull()
    expect(causaDeMarcar({ code: '23514', hint: 'lead' })).toBeNull()
    expect(causaDeMarcar({})).toBeNull()
  })
})
