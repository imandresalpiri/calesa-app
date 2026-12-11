import { describe, expect, it } from 'vitest'
import { esquemaPreferencia, preferenciasDesde } from './preferencias'

describe('la vista del stock de repuestos', () => {
  it('«repuestos.stock_vista» se lee si es tabla o tarjetas; otra cosa queda sin elegir', () => {
    expect(preferenciasDesde({ 'repuestos.stock_vista': 'tarjetas' }).vistaDeStock).toBe('tarjetas')
    expect(preferenciasDesde({ 'repuestos.stock_vista': 'lista' }).vistaDeStock).toBeNull()
    expect(
      esquemaPreferencia.safeParse({ clave: 'repuestos.stock_vista', valor: 'tabla' }).success,
    ).toBe(true)
    expect(
      esquemaPreferencia.safeParse({ clave: 'repuestos.stock_vista', valor: 'Tabla' }).success,
    ).toBe(false)
  })
})
