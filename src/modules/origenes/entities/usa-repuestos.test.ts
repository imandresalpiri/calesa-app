import { describe, expect, it } from 'vitest'
import {
  MOTIVO_SIN_CAMBIAR_USA_REPUESTOS,
  confirmacionDeApagar,
  motivoParaNoConfirmarApagar,
} from './usa-repuestos'

describe('confirmacionDeApagar', () => {
  it('nombra el origen y dice cuántos proyectos siguen abiertos', () => {
    expect(confirmacionDeApagar('Miami', 3)).toEqual({
      titulo: '¿Apagar repuestos en Miami?',
      descripcion:
        'Tiene 3 proyectos abiertos. Siguen visibles hasta cerrarse y no se crean nuevos.',
    })
  })

  it('uno solo va en singular y más que el tope, con «+»', () => {
    expect(confirmacionDeApagar('Miami', 1).descripcion).toBe(
      'Tiene 1 proyecto abierto. Sigue visible hasta cerrarse y no se crean nuevos.',
    )
    expect(confirmacionDeApagar('Miami', 200).descripcion).toContain('Tiene 200 proyectos')
    expect(confirmacionDeApagar('Miami', 201).descripcion).toContain('Tiene 200+ proyectos')
  })
})

describe('motivoParaNoConfirmarApagar', () => {
  const miami = { nombre: 'Miami', usaRepuestos: true }

  it('abre sólo encendido, con proyectos abiertos y con permiso', () => {
    expect(motivoParaNoConfirmarApagar(miami, 2)).toBeNull()
    expect(motivoParaNoConfirmarApagar(miami, null)).toBe(MOTIVO_SIN_CAMBIAR_USA_REPUESTOS)
    expect(motivoParaNoConfirmarApagar({ ...miami, usaRepuestos: false }, 2)).toBe(
      'Miami ya no usa repuestos.',
    )
    expect(motivoParaNoConfirmarApagar(miami, 0)).toContain('no tiene proyectos')
  })
})
