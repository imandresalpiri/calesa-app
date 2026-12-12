import { describe, expect, it } from 'vitest'
import { esquemaPreferencia, preferenciasDesde } from './preferencias'

describe('la vista de los repuestos de un proyecto', () => {
  it('«repuestos.items_vista» se lee si es tabla o tarjetas; otra cosa queda sin elegir', () => {
    expect(preferenciasDesde({ 'repuestos.items_vista': 'tarjetas' }).vistaDeItems).toBe('tarjetas')
    expect(preferenciasDesde({ 'repuestos.items_vista': 'lista' }).vistaDeItems).toBeNull()
    expect(
      esquemaPreferencia.safeParse({ clave: 'repuestos.items_vista', valor: 'tabla' }).success,
    ).toBe(true)
    expect(
      esquemaPreferencia.safeParse({ clave: 'repuestos.items_vista', valor: 'Tabla' }).success,
    ).toBe(false)
  })
})
