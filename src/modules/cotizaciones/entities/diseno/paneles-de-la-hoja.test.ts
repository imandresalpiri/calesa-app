import { describe, expect, it } from 'vitest'
import { cantidadDeAvisosDelDiseno, nombreDelBotonDeAvisosDelDiseno } from './paneles-de-la-hoja'

describe('nombreDelBotonDeAvisosDelDiseno', () => {
  it('dice la cantidad en singular y en plural', () => {
    expect(nombreDelBotonDeAvisosDelDiseno(1)).toBe('1 aviso')
    expect(nombreDelBotonDeAvisosDelDiseno(3)).toBe('3 avisos')
  })
})

describe('cantidadDeAvisosDelDiseno', () => {
  it('suma el rechazo y lo deducible', () => {
    expect(cantidadDeAvisosDelDiseno(false, 0)).toBe(0)
    expect(cantidadDeAvisosDelDiseno(true, 0)).toBe(1)
    expect(cantidadDeAvisosDelDiseno(true, 2)).toBe(3)
    expect(cantidadDeAvisosDelDiseno(false, 2)).toBe(2)
  })
})
