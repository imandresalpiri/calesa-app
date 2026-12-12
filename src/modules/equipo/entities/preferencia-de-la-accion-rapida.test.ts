import { describe, expect, it } from 'vitest'
import { esquemaPreferencia, preferenciasDesde } from './preferencias'

describe('«menu.accion_rapida»', () => {
  const clave = 'menu.accion_rapida'

  it('se lee si es una clave de «Nuevo»; otra cosa es sin elegir (null)', () => {
    expect(preferenciasDesde({ [clave]: 'cotizacion' }).accionRapida).toBe('cotizacion')
    expect(preferenciasDesde({ [clave]: 'vehiculo-al-cotizar' }).accionRapida).toBe(
      'vehiculo-al-cotizar',
    )
    expect(preferenciasDesde({ [clave]: 'borrar-todo' }).accionRapida).toBeNull()
    expect(preferenciasDesde({ [clave]: true }).accionRapida).toBeNull()
    expect(preferenciasDesde({}).accionRapida).toBeNull()
  })

  it('se guarda una clave del catálogo, o null para volver a la de por defecto', () => {
    expect(esquemaPreferencia.safeParse({ clave, valor: 'lead' }).success).toBe(true)
    expect(esquemaPreferencia.safeParse({ clave, valor: null }).success).toBe(true)
    expect(esquemaPreferencia.safeParse({ clave, valor: 'Lead' }).success).toBe(false)
    expect(esquemaPreferencia.safeParse({ clave, valor: 'otra' }).success).toBe(false)
    expect(esquemaPreferencia.safeParse({ clave, valor: 7 }).success).toBe(false)
  })
})
