import { describe, expect, it } from 'vitest'
import {
  opcionesDeLaVistaDeCompartir,
  textoDeItemsPorPagina,
  textoDeLaDensidad,
  textoDeLaVistaDeCompartir,
  textoDeLaZona,
  textoDelTema,
  textoDeVistos,
} from './resumen-de-preferencias'

describe('resumen de preferencias', () => {
  it('el tema desconocido no se inventa', () => {
    expect(textoDelTema(null)).toBeNull()
    expect(textoDelTema('dark')).toBe('Oscuro')
    expect(textoDelTema('system')).toBe('Como el dispositivo')
  })

  it('la densidad sin elegir es automática', () => {
    expect(textoDeLaDensidad(null)).toBe('Automática')
    expect(textoDeLaDensidad('comoda')).toBe('Cómoda')
  })

  it('los ítems por página sin elegir dicen el de fábrica', () => {
    expect(textoDeItemsPorPagina(null)).toBe('50 (de fábrica)')
    expect(textoDeItemsPorPagina(25)).toBe('25')
  })

  it('la zona sin elegir es la de la empresa', () => {
    expect(textoDeLaZona(null, 'America/La_Paz')).toBe('America/La Paz (la de la empresa)')
    expect(textoDeLaZona('America/Bogota', 'America/La_Paz')).toBe('America/Bogota')
  })

  it('vistos apagado dice No y encendido, cuánto recuerda', () => {
    expect(textoDeVistos({ activado: false, dias: 7, ultimo: true })).toBe('No')
    expect(textoDeVistos({ activado: true, dias: 30, ultimo: true })).toBe('Sí, 30 días')
    expect(textoDeVistos({ activado: true, dias: 365, ultimo: false })).toBe('Sí, 1 año')
  })

  it('la vista de compartir sin elegir es la de la empresa, y dice cuál si se pudo leer', () => {
    expect(textoDeLaVistaDeCompartir(null, 'imagen')).toBe('La de la empresa (Imagen)')
    expect(textoDeLaVistaDeCompartir(null, null)).toBe('La de la empresa')
    expect(textoDeLaVistaDeCompartir('pdf', 'texto')).toBe('PDF')
  })

  it('el selector de la vista de compartir ofrece la de la empresa primero y las tres vistas', () => {
    expect(opcionesDeLaVistaDeCompartir('texto')).toEqual([
      { valor: '', etiqueta: 'La de la empresa (Texto)' },
      { valor: 'imagen', etiqueta: 'Imagen' },
      { valor: 'texto', etiqueta: 'Texto' },
      { valor: 'pdf', etiqueta: 'PDF' },
    ])
  })
})
