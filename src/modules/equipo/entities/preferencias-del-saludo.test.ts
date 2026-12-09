import { describe, expect, it } from 'vitest'
import { esquemaPreferencia, preferenciasDesde } from './preferencias'

describe('el nombre de saludo (`saludo.nombre`)', () => {
  it('lee un texto de hasta 20 caracteres; otra cosa es sin elegir', () => {
    expect(preferenciasDesde({ 'saludo.nombre': 'Andy' }).nombreDeSaludo).toBe('Andy')
    expect(preferenciasDesde({ 'saludo.nombre': '   ' }).nombreDeSaludo).toBeNull()
    expect(preferenciasDesde({ 'saludo.nombre': 'a'.repeat(21) }).nombreDeSaludo).toBeNull()
    expect(preferenciasDesde({ 'saludo.nombre': 7 }).nombreDeSaludo).toBeNull()
  })

  it('se guarda recortado; null borra la elección', () => {
    const guardar = (valor: unknown) =>
      esquemaPreferencia.safeParse({ clave: 'saludo.nombre', valor })
    expect(guardar('  Andy ').data).toEqual({ clave: 'saludo.nombre', valor: 'Andy' })
    expect(guardar(null).success).toBe(true)
    expect(guardar('').success).toBe(false)
    expect(guardar('a'.repeat(21)).success).toBe(false)
  })
})
