import { describe, expect, it } from 'vitest'
import { buscarDatos, DATOS_POR_PAGINA, sinTildes } from './buscar-datos'

const DATOS = [
  { clave: 'marca', etiqueta: 'Marca', grupo: 'Vehículo' },
  { clave: 'anio', etiqueta: 'Año', grupo: 'Vehículo' },
  { clave: 'total', etiqueta: 'Total', grupo: 'Cotización' },
  { clave: 'vigencia', etiqueta: 'Válida hasta', grupo: 'Cotización' },
  { clave: 'cliente', etiqueta: 'Cliente', grupo: 'Cliente' },
  { clave: 'sin_grupo', etiqueta: 'Suelto' },
]

const titulos = (r: ReturnType<typeof buscarDatos>) => r.grupos.map((g) => g.titulo)

describe('buscarDatos', () => {
  it('sin lo escrito, todos agrupados en el orden en que llegan', () => {
    const r = buscarDatos(DATOS, '')
    expect(titulos(r)).toEqual(['Vehículo', 'Cotización', 'Cliente', ''])
    expect(r.grupos[0]?.datos.map((d) => d.clave)).toEqual(['marca', 'anio'])
    expect(r.hayMas).toBe(false)
  })

  it('busca sin mayúsculas ni tildes, por nombre, por clave y por grupo', () => {
    expect(buscarDatos(DATOS, 'ANO').grupos[0]?.datos.map((d) => d.clave)).toEqual(['anio'])
    expect(buscarDatos(DATOS, 'valida').grupos[0]?.datos[0]?.clave).toBe('vigencia')
    expect(buscarDatos(DATOS, 'sin_grupo').grupos[0]?.datos[0]?.clave).toBe('sin_grupo')
    expect(buscarDatos(DATOS, 'cotizacion').grupos[0]?.datos.map((d) => d.clave)).toEqual([
      'total',
      'vigencia',
    ])
  })

  it('pide todas las palabras', () => {
    expect(buscarDatos(DATOS, 'valida hasta').grupos[0]?.datos[0]?.clave).toBe('vigencia')
    expect(buscarDatos(DATOS, 'valida marca').grupos).toEqual([])
  })

  it('sin coincidencias no hay grupos ni «ver más»', () => {
    expect(buscarDatos(DATOS, 'zzz')).toEqual({ grupos: [], hayMas: false })
  })

  it('corta en el tope y dice que hay más; con otro tanto, ya no', () => {
    const muchos = Array.from({ length: 120 }, (_, n) => ({
      clave: `ficha.campo_${String(n)}`,
      etiqueta: `Campo ${String(n)}`,
      grupo: 'Ficha',
    }))
    const primera = buscarDatos(muchos, '')
    expect(primera.grupos[0]?.datos).toHaveLength(DATOS_POR_PAGINA)
    expect(primera.hayMas).toBe(true)
    const segunda = buscarDatos(muchos, '', DATOS_POR_PAGINA * 2)
    expect(segunda.grupos[0]?.datos).toHaveLength(100)
    expect(segunda.hayMas).toBe(true)
    expect(buscarDatos(muchos, '', DATOS_POR_PAGINA * 3).hayMas).toBe(false)
  })

  it('el tope cuenta lo que coincide, no lo que hay', () => {
    const muchos = Array.from({ length: 80 }, (_, n) => ({
      clave: n === 79 ? 'raro' : `c${String(n)}`,
      etiqueta: n === 79 ? 'Raro' : `Campo ${String(n)}`,
    }))
    expect(buscarDatos(muchos, 'raro')).toMatchObject({ hayMas: false })
  })
})

describe('sinTildes', () => {
  it('quita tildes y pasa a minúsculas', () => {
    expect(sinTildes('Ubicación ÑANDÚ')).toBe('ubicacion nandu')
  })
})
