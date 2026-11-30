import { describe, expect, it } from 'vitest'
import { PANEL_DE_VISTA_DE_COMPARTIR, textoDeLaVistaDeLaEmpresa } from './vista-de-compartir'

describe('vista de compartir de la empresa', () => {
  it('la tarjeta nombra cada vista', () => {
    expect(textoDeLaVistaDeLaEmpresa('imagen')).toBe('Imagen')
    expect(textoDeLaVistaDeLaEmpresa('texto')).toBe('Texto')
    expect(textoDeLaVistaDeLaEmpresa('pdf')).toBe('PDF')
  })

  it('su modal va en ?panel=compartir', () => {
    expect(PANEL_DE_VISTA_DE_COMPARTIR).toBe('compartir')
  })
})
