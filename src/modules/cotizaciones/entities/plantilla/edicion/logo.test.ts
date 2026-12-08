import { describe, expect, it } from 'vitest'
import { contenidoDelLogo, opcionesDelLogo, SIN_LOGO_OSCURO, type LogoParaElegir } from './logo'

const ROSA = '0f8b2c4e-1a2b-4c3d-8e9f-0a1b2c3d4e5f'
const VERDE = '1f8b2c4e-1a2b-4c3d-8e9f-0a1b2c3d4e5f'
const SIN_ARCHIVO = '2f8b2c4e-1a2b-4c3d-8e9f-0a1b2c3d4e5f'

const LOGOS: LogoParaElegir[] = [
  { id: ROSA, nombre: 'Rosa', url: 'https://x/rosa.png' },
  { id: 'oscuro', nombre: 'Para fondo oscuro', url: 'https://x/oscuro.png' },
  { id: 'principal', nombre: 'Principal', url: 'https://x/principal.png' },
  { id: SIN_ARCHIVO, nombre: 'Vacía', url: null },
  { id: VERDE, nombre: 'Verde', url: 'https://x/verde.png' },
]

const ids = (logos: readonly LogoParaElegir[], variante?: string) =>
  opcionesDelLogo(logos, variante).opciones.map((o) => o.id)

describe('opcionesDelLogo', () => {
  it('los fijos primero y las propias en su orden; una propia sin archivo no es opción', () => {
    expect(ids(LOGOS)).toEqual(['principal', 'oscuro', ROSA, VERDE])
  })

  it('sin dato, la Principal va marcada', () => {
    const { opciones, yaNoEsta } = opcionesDelLogo(LOGOS, undefined)
    expect(yaNoEsta).toBe(false)
    expect(opciones.filter((o) => o.elegida).map((o) => o.id)).toEqual(['principal'])
  })

  it('la variante de la celda va marcada', () => {
    const { opciones } = opcionesDelLogo(LOGOS, VERDE)
    expect(opciones.filter((o) => o.elegida).map((o) => o.id)).toEqual([VERDE])
  })

  it('la oscura sin archivo va apagada con su motivo; la Principal sin archivo se elige', () => {
    const sinArchivos = LOGOS.map((l) =>
      l.id === 'oscuro' || l.id === 'principal' ? { ...l, url: null } : l,
    )
    const { opciones } = opcionesDelLogo(sinArchivos, undefined)
    expect(opciones.find((o) => o.id === 'oscuro')?.apagada).toBe(SIN_LOGO_OSCURO)
    expect(opciones.find((o) => o.id === 'principal')).toMatchObject({
      apagada: null,
      elegida: true,
    })
  })

  it('una variante que ya no está (o la oscura sin archivo): ninguna marcada y se avisa', () => {
    for (const [logos, variante] of [
      [LOGOS, SIN_ARCHIVO],
      [LOGOS, '3f8b2c4e-1a2b-4c3d-8e9f-0a1b2c3d4e5f'],
      [LOGOS.map((l) => (l.id === 'oscuro' ? { ...l, url: null } : l)), 'oscuro'],
    ] as const) {
      const { opciones, yaNoEsta } = opcionesDelLogo(logos, variante)
      expect(yaNoEsta).toBe(true)
      expect(opciones.some((o) => o.elegida)).toBe(false)
    }
  })
})

describe('contenidoDelLogo', () => {
  it('la Principal va sin variante; las demás, con su id', () => {
    expect(contenidoDelLogo('principal')).toEqual({ tipo: 'logo' })
    expect(contenidoDelLogo('oscuro')).toEqual({ tipo: 'logo', variante: 'oscuro' })
    expect(contenidoDelLogo(ROSA)).toEqual({ tipo: 'logo', variante: ROSA })
  })
})
