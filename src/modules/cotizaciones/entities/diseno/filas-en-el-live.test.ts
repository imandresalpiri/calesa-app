import { describe, expect, it } from 'vitest'
import {
  claveDeLaFila,
  columnasDelBloqueEnElLive,
  etiquetaDeLaFila,
  filaParaOcultar,
  filasQueFaltan,
  mismaFila,
  paginaDeFilas,
} from './filas-en-el-live'

describe('mismaFila: una fila se reconoce por sus valores, como la compara la base', () => {
  it('sin importar el orden de las claves; 1 y 1.0 son el mismo número; "1" es otro valor; una clave de más es otra fila', () => {
    expect(mismaFila({ a: 1, b: 'x' }, { b: 'x', a: 1.0 })).toBe(true)
    expect(mismaFila({ a: 1 }, { a: '1' })).toBe(false)
    expect(mismaFila({ a: 1 }, { a: 1, b: true })).toBe(false)
    expect(claveDeLaFila({ b: false, a: 2 })).toBe(claveDeLaFila({ a: 2, b: false }))
  })
})

describe('filaParaOcultar', () => {
  it('la que el diseño puede guardar, tal cual; con un nulo o un texto de más de 200, nula', () => {
    expect(filaParaOcultar({ destino: 'lpz', cliente: 110, vigente: true })).toEqual({
      destino: 'lpz',
      cliente: 110,
      vigente: true,
    })
    expect(filaParaOcultar({ destino: null })).toBeNull()
    expect(filaParaOcultar({ nota: 'x'.repeat(201) })).toBeNull()
  })
})

describe('etiquetaDeLaFila', () => {
  it('los valores de las columnas del bloque, con su formato, unidos con « · »; sin columnas, todos', () => {
    const columnas = [
      { clave: 'destino', tipo: 'texto' },
      { clave: 'cliente', tipo: 'numero' },
      { clave: 'nota', tipo: 'texto' },
    ]
    expect(etiquetaDeLaFila({ destino: 'La Paz', cliente: 1200.5 }, columnas, 'es-BO')).toBe(
      'La Paz · 1.200,5 · —',
    )
    expect(etiquetaDeLaFila({ destino: 'La Paz', vigente: true }, [], 'es-BO')).toBe('La Paz · Sí')
  })
})

describe('paginaDeFilas', () => {
  const filas = ['Árbol', 'arco', 'Barco', 'cama', 'Dado'].map((etiqueta) => ({
    fila: { etiqueta },
    etiqueta,
  }))

  it('pagina lo hallado; busca sin tildes ni mayúsculas desde la primera letra', () => {
    const primera = paginaDeFilas(filas, '', 0, 2)
    expect(primera.filas.map((f) => f.etiqueta)).toEqual(['Árbol', 'arco'])
    expect(primera).toMatchObject({ pagina: 0, hayAnterior: false, haySiguiente: true })
    expect(paginaDeFilas(filas, '', 2, 2)).toMatchObject({
      pagina: 2,
      hayAnterior: true,
      haySiguiente: false,
    })
    expect(paginaDeFilas(filas, 'AR', 0, 10).filas.map((f) => f.etiqueta)).toEqual([
      'Árbol',
      'arco',
      'Barco',
    ])
  })

  it('una página que ya no existe es la última; sin nada hallado, una vacía', () => {
    expect(paginaDeFilas(filas, 'ar', 5, 2)).toMatchObject({ pagina: 1, haySiguiente: false })
    expect(paginaDeFilas(filas, 'zzz', 3, 2)).toEqual({
      filas: [],
      pagina: 0,
      hayAnterior: false,
      haySiguiente: false,
    })
  })
})

describe('filasQueFaltan', () => {
  it('las escondidas que la tabla ya no tiene', () => {
    expect(
      filasQueFaltan(
        [{ destino: 'lpz' }, { destino: 'scz' }],
        [{ destino: 'scz' }, { destino: 'cbba' }],
      ),
    ).toEqual([{ destino: 'lpz' }])
  })
})

describe('columnasDelBloqueEnElLive', () => {
  const catalogo = [
    { clave: 'destino', etiqueta: 'Destino', tipo: 'texto' },
    { clave: 'cliente', etiqueta: 'Cliente', tipo: 'numero' },
    { clave: 'oficina', etiqueta: 'Oficina', tipo: 'numero' },
  ]

  it('sin lista, todas las de la tabla; con lista, las suyas que la tabla tiene; cada una dice si se ve', () => {
    expect(
      columnasDelBloqueEnElLive(
        { tipo: 'tabla', tabla: 't', columnas_ocultas_en_live: ['oficina'] },
        catalogo,
      ),
    ).toEqual({
      columnas: [
        { columna: 'destino', etiqueta: 'Destino', visible: true },
        { columna: 'cliente', etiqueta: 'Cliente', visible: true },
        { columna: 'oficina', etiqueta: 'Oficina', visible: false },
      ],
      todasOcultas: false,
    })
    expect(
      columnasDelBloqueEnElLive(
        {
          tipo: 'tabla',
          tabla: 't',
          columnas: [{ columna: 'oficina' }, { columna: 'ya_no' }],
          columnas_ocultas_en_live: ['oficina'],
        },
        catalogo,
      ),
    ).toEqual({
      columnas: [{ columna: 'oficina', etiqueta: 'Oficina', visible: false }],
      todasOcultas: true,
    })
  })
})
