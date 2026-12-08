import { describe, expect, it } from 'vitest'
import {
  celdasConElLogoQueYaNoEsta,
  esVarianteDelLogo,
  logoDeLaCelda,
  urlsDelLogoEnLasCeldas,
  type VarianteDelLogoDeLaTarjeta,
} from './variante-del-logo'

const ID = '0f8b2c4e-1a2b-4c3d-8e9f-0a1b2c3d4e5f'
const OTRO = '1f8b2c4e-1a2b-4c3d-8e9f-0a1b2c3d4e5f'
const PRINCIPAL = { nombre: 'Calesa', url: 'https://x/principal.png' }
const VARIANTES: VarianteDelLogoDeLaTarjeta[] = [
  { id: 'oscuro', url: 'https://x/oscuro.png' },
  { id: ID, url: 'https://x/rosa.png' },
]
const contexto = (
  logo: typeof PRINCIPAL | null,
  variantesDelLogo: VarianteDelLogoDeLaTarjeta[] | null = VARIANTES,
) => ({ empresa: 'Calesa SRL', logo, variantesDelLogo })

describe('esVarianteDelLogo', () => {
  it('admite la oscura y el id en minúsculas de una variante', () => {
    expect(esVarianteDelLogo('oscuro')).toBe(true)
    expect(esVarianteDelLogo(ID)).toBe(true)
  })

  it('rechaza la principal (va sin la clave), mayúsculas, vacío y lo que no es texto', () => {
    for (const v of [
      'principal',
      'OSCURO',
      ID.toUpperCase(),
      '',
      ` ${ID}`,
      `${ID}\n`,
      null,
      7,
      undefined,
    ])
      expect(esVarianteDelLogo(v)).toBe(false)
  })
})

describe('logoDeLaCelda', () => {
  it('sin el dato, el Principal y sin aviso', () => {
    expect(logoDeLaCelda(contexto(PRINCIPAL), undefined)).toEqual({
      logo: PRINCIPAL,
      yaNoEsta: false,
    })
  })

  it('la variante elegida, con el nombre del logo', () => {
    expect(logoDeLaCelda(contexto(PRINCIPAL), ID)).toEqual({
      logo: { nombre: 'Calesa', url: 'https://x/rosa.png' },
      yaNoEsta: false,
    })
    expect(logoDeLaCelda(contexto(PRINCIPAL), 'oscuro').logo?.url).toBe('https://x/oscuro.png')
  })

  it('una variante que ya no está: el Principal, con aviso', () => {
    expect(logoDeLaCelda(contexto(PRINCIPAL), OTRO)).toEqual({ logo: PRINCIPAL, yaNoEsta: true })
  })

  it('sin la lista de variantes: el Principal, sin aviso', () => {
    expect(logoDeLaCelda(contexto(PRINCIPAL, null), ID)).toEqual({
      logo: PRINCIPAL,
      yaNoEsta: false,
    })
  })

  it('sin Principal: la variante con el nombre de la empresa; sin ella, nada', () => {
    expect(logoDeLaCelda(contexto(null), ID).logo).toEqual({
      nombre: 'Calesa SRL',
      url: 'https://x/rosa.png',
    })
    expect(logoDeLaCelda(contexto(null), OTRO)).toEqual({ logo: null, yaNoEsta: true })
    expect(logoDeLaCelda(contexto(null), undefined).logo).toBeNull()
  })
})

describe('celdasConElLogoQueYaNoEsta', () => {
  const plantilla = {
    celdas: [
      { id: 'a', contenido: { tipo: 'logo' } },
      { id: 'b', contenido: { tipo: 'logo', variante: OTRO } },
      { id: 'c', contenido: { tipo: 'logo', variante: ID } },
      { id: 'd', contenido: { tipo: 'texto' } },
      { id: 'e', contenido: { tipo: 'logo', variante: 'oscuro' } },
    ],
  }

  it('las celdas cuya variante no está, en orden', () => {
    expect(celdasConElLogoQueYaNoEsta(plantilla, [{ id: ID, url: 'u' }])).toEqual(['b', 'e'])
  })

  it('sin la lista, ninguna', () => {
    expect(celdasConElLogoQueYaNoEsta(plantilla, null)).toEqual([])
  })
})

describe('urlsDelLogoEnLasCeldas', () => {
  it('lo que dibuja cada celda de logo, una vez, sin la muestra', () => {
    const plantilla = {
      celdas: [
        { id: 'a', contenido: { tipo: 'logo' } },
        { id: 'b', contenido: { tipo: 'logo', variante: ID } },
        { id: 'c', contenido: { tipo: 'logo', variante: OTRO } },
        { id: 'd', contenido: { tipo: 'texto' } },
      ],
    }
    expect(urlsDelLogoEnLasCeldas(contexto(PRINCIPAL), plantilla)).toEqual([
      'https://x/principal.png',
      'https://x/rosa.png',
    ])
    expect(urlsDelLogoEnLasCeldas(contexto({ nombre: 'E', url: '' }, null), plantilla)).toEqual([])
  })
})
