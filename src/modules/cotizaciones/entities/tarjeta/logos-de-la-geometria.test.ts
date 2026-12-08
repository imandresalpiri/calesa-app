import { describe, expect, it } from 'vitest'
import type { CeldaDibujada } from './geometria-de-la-tarjeta'
import { urlsDeLosLogos } from './logos-de-la-geometria'

const celda = (contenido: CeldaDibujada['contenido']) => ({ contenido }) as CeldaDibujada

describe('urlsDeLosLogos', () => {
  it('cada URL una vez, en orden, de todas las geometrías y sin la muestra', () => {
    const tarjeta = {
      celdas: [
        celda({ tipo: 'logo', nombre: 'E', url: 'https://x/azul.png' }),
        celda({ tipo: 'vacio' }),
        celda({ tipo: 'logo', nombre: 'E', url: 'https://x/rosa.png' }),
      ],
    }
    const hermana = {
      celdas: [
        celda({ tipo: 'logo', nombre: 'E', url: 'https://x/rosa.png' }),
        celda({ tipo: 'logo', nombre: 'E', url: '' }),
      ],
    }
    expect(urlsDeLosLogos([tarjeta, hermana])).toEqual(['https://x/azul.png', 'https://x/rosa.png'])
  })

  it('sin celdas de logo, ninguna', () => {
    expect(urlsDeLosLogos([{ celdas: [celda({ tipo: 'vacio' })] }])).toEqual([])
  })
})
