import { describe, expect, it } from 'vitest'
import { chipsDe } from './chips'
import type { EsquemaDeFiltros } from './esquema'
import { filtrosQueOrdenan, leerModo, ordenaDeVerdad } from './modo'
import { clavesDeUrl, hayFiltros, leerFiltros, limpiarFiltros, parametrosDeFiltros } from './url'

const ESQUEMA: EsquemaDeFiltros = {
  ordenable: true,
  busqueda: { clave: 'q', etiqueta: 'Buscar' },
  filtros: [
    { tipo: 'booleano', clave: 'favoritos', etiqueta: 'Favoritos' },
    { tipo: 'texto', clave: 'a.color', etiqueta: 'Color' },
    {
      tipo: 'eleccion',
      clave: 'tachados',
      etiqueta: 'Tachados',
      porDefecto: 'ocultar',
      opciones: [
        { valor: 'ocultar', etiqueta: 'Ocultarlos' },
        { valor: 'incluir', etiqueta: 'Mostrarlos también', noOrdena: true },
        { valor: 'solo', etiqueta: 'Solo los tachados' },
      ],
    },
  ],
}
const { ordenable: _, ...SIN_MODO } = ESQUEMA
const leer = (url: string, esquema: EsquemaDeFiltros = ESQUEMA) =>
  leerFiltros(esquema, Object.fromEntries(new URLSearchParams(url)))

describe('leerModo', () => {
  it('sólo «ordenar» ordena; lo desconocido, lo repetido o nada filtra', () => {
    expect(leerModo('ordenar')).toBe('ordenar')
    expect([undefined, null, '', 'xyz', 'ORDENAR', ['ordenar', 'ordenar']].map(leerModo)).toEqual(
      Array(6).fill('filtrar'),
    )
  })
})

describe('el modo en la URL', () => {
  it('se lee sólo en un esquema ordenable, y «filtrar» no deja rastro', () => {
    expect(leer('modo=ordenar')).toEqual({ busqueda: '', porClave: {}, modo: 'ordenar' })
    expect(leer('modo=xyz')).toEqual({ busqueda: '', porClave: {} })
    expect(leer('modo=ordenar', SIN_MODO)).toEqual({ busqueda: '', porClave: {} })
  })

  it('limpiar lo quita, una vista lo guarda y solo no cuenta como filtro', () => {
    expect(clavesDeUrl(ESQUEMA)).toContain('modo')
    expect(clavesDeUrl(SIN_MODO)).not.toContain('modo')
    expect(limpiarFiltros(ESQUEMA)).toMatchObject({ modo: null, favoritos: null })
    expect(parametrosDeFiltros(ESQUEMA, leer('favoritos=si&modo=ordenar'))).toEqual({
      favoritos: 'si',
      modo: 'ordenar',
    })
    expect(parametrosDeFiltros(ESQUEMA, leer('favoritos=si'))).toEqual({ favoritos: 'si' })
    expect(hayFiltros(leer('modo=ordenar'))).toBe(false)
  })
})

describe('los filtros que ordenan', () => {
  it('cuenta los puestos; la búsqueda y una opción que amplía, no', () => {
    const cuantos = (url: string) => filtrosQueOrdenan(ESQUEMA, leer(url))
    expect(cuantos('q=ana')).toBe(0)
    expect(cuantos('tachados=incluir')).toBe(0)
    expect(cuantos('tachados=solo')).toBe(1)
    expect(cuantos('favoritos=si&a.color=gris&q=ana')).toBe(2)
  })

  it('ordena de verdad sólo con «Ordenar» y un filtro que ordene', () => {
    expect(ordenaDeVerdad(ESQUEMA, leer('favoritos=si&modo=ordenar'))).toBe(true)
    expect(ordenaDeVerdad(ESQUEMA, leer('favoritos=si'))).toBe(false)
    expect(ordenaDeVerdad(ESQUEMA, leer('modo=ordenar&q=ana'))).toBe(false)
    expect(ordenaDeVerdad(ESQUEMA, leer('modo=ordenar&tachados=incluir'))).toBe(false)
  })
})

describe('una elección cuyo valor por defecto quita filas', () => {
  const CON_ESTADO: EsquemaDeFiltros = {
    ordenable: true,
    busqueda: null,
    filtros: [
      {
        tipo: 'eleccion',
        clave: 'estado',
        etiqueta: 'Estado',
        porDefecto: 'abiertos',
        porDefectoOrdena: true,
        opciones: [
          { valor: 'abiertos', etiqueta: 'Abiertos' },
          { valor: 'cerrados', etiqueta: 'Cerrados' },
          { valor: 'todos', etiqueta: 'Todos', noOrdena: true },
        ],
      },
    ],
  }
  const leido = (url: string) => leer(url, CON_ESTADO)

  it('ordena sin estar en la URL; la que amplía, no', () => {
    expect(ordenaDeVerdad(CON_ESTADO, leido('modo=ordenar'))).toBe(true)
    expect(ordenaDeVerdad(CON_ESTADO, leido('modo=ordenar&estado=cerrados'))).toBe(true)
    expect(ordenaDeVerdad(CON_ESTADO, leido('modo=ordenar&estado=todos'))).toBe(false)
    expect(ordenaDeVerdad(CON_ESTADO, leido(''))).toBe(false)
  })

  it('cuenta en el chip del modo, sin chip propio', () => {
    expect(chipsDe(CON_ESTADO, leido('modo=ordenar')).map((c) => c.texto)).toEqual([
      'Ordenando por 1 filtro',
    ])
    expect(chipsDe(CON_ESTADO, leido(''))).toEqual([])
  })
})

describe('el chip del modo', () => {
  const chips = (url: string) => chipsDe(ESQUEMA, leer(url))

  it('va primero, dice cuántos ordenan y quitarlo vuelve a filtrar', () => {
    expect(chips('favoritos=si&modo=ordenar')[0]).toEqual({
      id: 'modo',
      texto: 'Ordenando por 1 filtro',
      nombre: 'Ordenando por 1 filtro: volver a filtrar',
      alQuitar: { modo: null },
    })
    expect(chips('favoritos=si&a.color=gris&q=ana&modo=ordenar').map((c) => c.texto)).toEqual([
      'Ordenando por 2 filtros',
      '«ana»',
      'Favoritos: sí',
      'Color: «gris»',
    ])
  })

  it('sin nada que ordene no hay chip', () => {
    expect(chips('modo=ordenar')).toEqual([])
    expect(chips('favoritos=si').map((c) => c.id)).toEqual(['favoritos'])
  })
})
