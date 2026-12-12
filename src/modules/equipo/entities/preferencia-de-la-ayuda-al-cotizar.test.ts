import { describe, expect, it } from 'vitest'
import { esquemaPreferencia, preferenciasDesde } from './preferencias'

describe('«repuestos.cotizar.ayuda»', () => {
  const clave = 'repuestos.cotizar.ayuda'
  it('se lee si es un booleano y, si no, queda sin elegir', () => {
    expect(preferenciasDesde({ [clave]: true }).ayudaAlCotizarRepuestos).toBe(true)
    expect(preferenciasDesde({ [clave]: false }).ayudaAlCotizarRepuestos).toBe(false)
    expect(preferenciasDesde({ [clave]: 'abierta' }).ayudaAlCotizarRepuestos).toBeNull()
    expect(preferenciasDesde({}).ayudaAlCotizarRepuestos).toBeNull()
  })

  it('se guarda como booleano o se borra con null', () => {
    expect(esquemaPreferencia.safeParse({ clave, valor: true }).success).toBe(true)
    expect(esquemaPreferencia.safeParse({ clave, valor: null }).success).toBe(true)
    expect(esquemaPreferencia.safeParse({ clave, valor: 'si' }).success).toBe(false)
  })
})
