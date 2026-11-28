import { describe, expect, it } from 'vitest'
import { vistaVecina } from './vistas'

describe('vistaVecina', () => {
  it('las flechas pasan a la vecina y dan la vuelta', () => {
    expect(vistaVecina('imagen', 'ArrowRight')).toBe('texto')
    expect(vistaVecina('texto', 'ArrowDown')).toBe('pdf')
    expect(vistaVecina('pdf', 'ArrowRight')).toBe('imagen')
    expect(vistaVecina('imagen', 'ArrowLeft')).toBe('pdf')
    expect(vistaVecina('texto', 'ArrowUp')).toBe('imagen')
  })

  it('Inicio y Fin van a los extremos', () => {
    expect(vistaVecina('pdf', 'Home')).toBe('imagen')
    expect(vistaVecina('imagen', 'End')).toBe('pdf')
  })

  it('otra tecla no mueve', () => {
    expect(vistaVecina('texto', 'Enter')).toBeNull()
    expect(vistaVecina('texto', 'a')).toBeNull()
  })
})
