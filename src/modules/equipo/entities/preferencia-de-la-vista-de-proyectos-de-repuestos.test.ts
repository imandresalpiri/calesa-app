import { describe, expect, it } from 'vitest'
import { esquemaPreferencia, preferenciasDesde } from './preferencias'

describe('la vista de la lista de proyectos de repuestos', () => {
  it('«repuestos.proyectos_vista» se lee si es tabla o tarjetas; otra cosa queda sin elegir', () => {
    expect(
      preferenciasDesde({ 'repuestos.proyectos_vista': 'tabla' }).vistaDeProyectosDeRepuestos,
    ).toBe('tabla')
    expect(
      preferenciasDesde({ 'repuestos.proyectos_vista': 'lista' }).vistaDeProyectosDeRepuestos,
    ).toBeNull()
    expect(
      esquemaPreferencia.safeParse({ clave: 'repuestos.proyectos_vista', valor: 'tarjetas' })
        .success,
    ).toBe(true)
    expect(
      esquemaPreferencia.safeParse({ clave: 'repuestos.proyectos_vista', valor: 'Tabla' }).success,
    ).toBe(false)
  })
})
