import { describe, expect, it } from 'vitest'
import { opcionesDeLaVistaPorDefecto, vistaAlAbrir, VISTAS, vistaVecina } from './vistas'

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

describe('vistaAlAbrir', () => {
  it('manda la de la persona; sin elegir, la de la empresa', () => {
    for (const deLaEmpresa of VISTAS) {
      for (const deLaPersona of VISTAS) {
        expect(vistaAlAbrir({ deLaPersona, deLaEmpresa, pdfPosible: true })).toEqual({
          vista: deLaPersona,
          cayoAImagen: false,
        })
      }
      expect(vistaAlAbrir({ deLaPersona: null, deLaEmpresa, pdfPosible: true })).toEqual({
        vista: deLaEmpresa,
        cayoAImagen: false,
      })
    }
  })

  it('el PDF sin red abre en la imagen y lo dice; la imagen y el texto sin red no caen', () => {
    expect(vistaAlAbrir({ deLaPersona: 'pdf', deLaEmpresa: 'texto', pdfPosible: false })).toEqual({
      vista: 'imagen',
      cayoAImagen: true,
    })
    expect(vistaAlAbrir({ deLaPersona: null, deLaEmpresa: 'pdf', pdfPosible: false })).toEqual({
      vista: 'imagen',
      cayoAImagen: true,
    })
    expect(vistaAlAbrir({ deLaPersona: 'texto', deLaEmpresa: 'pdf', pdfPosible: false })).toEqual({
      vista: 'texto',
      cayoAImagen: false,
    })
    expect(vistaAlAbrir({ deLaPersona: null, deLaEmpresa: 'imagen', pdfPosible: false })).toEqual({
      vista: 'imagen',
      cayoAImagen: false,
    })
  })
})

describe('opcionesDeLaVistaPorDefecto', () => {
  it('las tres vistas y al final la de la empresa, que dice cuál es', () => {
    expect(opcionesDeLaVistaPorDefecto('texto')).toEqual([
      { valor: 'imagen', etiqueta: 'Imagen' },
      { valor: 'texto', etiqueta: 'Texto' },
      { valor: 'pdf', etiqueta: 'PDF' },
      { valor: 'empresa', etiqueta: 'Lo de la empresa (Texto)' },
    ])
  })
})
