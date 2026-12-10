import { describe, expect, it } from 'vitest'
import { leerFiltros } from '@/shared/lib/filtros'
import type { Concesion, Permisos } from '@/shared/lib/permisos'
import {
  CLAVE_DE_CLASE,
  CLAVE_DE_CUALES,
  MINIMO_DE_BUSQUEDA_DE_COTIZACIONES,
  MINIMO_DE_BUSQUEDA_EN_UN_LEAD,
  esquemaDelListado,
  minimoDelListado,
  origenDelListado,
  origenParaNueva,
  pedidoDelListado,
  queBuscaElListado,
} from './filtros-del-listado'

const A = '0b7a2f0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b'
const B = '1c8b3a1f-2d3e-4f60-9bac-1d2e3f4a5b6c'
const origenes = [
  { id: A, nombre: 'Subasta' },
  { id: B, nombre: 'Concesionario' },
]

const pedido = (parametros: Record<string, string>, visibles = origenes) =>
  pedidoDelListado(leerFiltros(esquemaDelListado(), parametros), {
    cursor: null,
    tamano: 50,
    origen: origenDelListado(parametros['origen'], visibles),
  })

describe('esquemaDelListado', () => {
  it('trae Clase y Cuáles: el origen es de las pestañas, no del esquema', () => {
    expect(esquemaDelListado().filtros.map((filtro) => filtro.clave)).toEqual([
      CLAVE_DE_CLASE,
      CLAVE_DE_CUALES,
    ])
  })

  it('tiene búsqueda por número, título, cliente, vehículo o autor, con el mínimo del buscador', () => {
    expect(esquemaDelListado().busqueda).toMatchObject({
      clave: 'q',
      etiqueta: 'Buscar por número, título, cliente, vehículo o autor',
      marcador: 'Número, título, cliente, vehículo o autor',
      minimo: MINIMO_DE_BUSQUEDA_DE_COTIZACIONES,
    })
  })

  it('Clase y Cuáles empiezan en «Todas»', () => {
    const [clase, cuales] = esquemaDelListado().filtros
    expect(clase?.tipo === 'eleccion' && clase.opciones.map((o) => o.etiqueta)).toEqual([
      'Todas',
      'Preventa',
      'Final',
    ])
    expect(cuales?.tipo === 'eleccion' && cuales.opciones.map((o) => o.etiqueta)).toEqual([
      'Todas',
      'Mías',
    ])
  })
})

describe('pedidoDelListado con «Ordenar»', () => {
  it('con «Ordenar» y un filtro puesto, ordena; sin filtros, sólo con una búsqueda o filtrando, no', () => {
    expect(pedido({ modo: 'ordenar', cuales: 'mias' })).toEqual({
      mias: true,
      ordena: true,
      cursor: null,
      tamano: 50,
    })
    expect(pedido({ modo: 'ordenar', clase: 'final', q: 'García' }).ordena).toBe(true)
    expect(pedido({ modo: 'ordenar' })).toEqual({ cursor: null, tamano: 50 })
    expect(pedido({ modo: 'ordenar', q: 'García' })).not.toHaveProperty('ordena')
    expect(pedido({ modo: 'otro', cuales: 'mias' })).not.toHaveProperty('ordena')
    expect(pedido({ cuales: 'mias' })).not.toHaveProperty('ordena')
  })
})

describe('pedidoDelListado', () => {
  it('sin nada en la URL no filtra: la primera página del tamaño pedido', () => {
    expect(pedido({})).toEqual({ cursor: null, tamano: 50 })
  })

  it('lee lo que se busca, sin los espacios de los bordes, junto a los demás filtros', () => {
    expect(pedido({ q: '  García  ', clase: 'final' })).toEqual({
      texto: 'García',
      clase: 'final',
      cursor: null,
      tamano: 50,
    })
    // Un número busca con menos del mínimo de letras («5», «#5»).
    expect(pedido({ q: '#5' })).toEqual({ texto: '#5', cursor: null, tamano: 50 })
    expect(pedido({ q: '1234' })).toEqual({ texto: '1234', cursor: null, tamano: 50 })
  })

  it('un texto que no alcanza el mínimo no busca: la URL escrita a mano o una vista vieja lo descartan', () => {
    expect(pedido({ q: 'ab' })).toEqual({ cursor: null, tamano: 50 })
    expect(pedido({ q: '   ' })).toEqual({ cursor: null, tamano: 50 })
    expect(pedido({ q: '__' })).toEqual({ cursor: null, tamano: 50 })
  })

  it('lee origen, clase y mías', () => {
    expect(pedido({ origen: B, clase: 'final', cuales: 'mias' })).toEqual({
      origenId: B,
      clase: 'final',
      mias: true,
      cursor: null,
      tamano: 50,
    })
  })

  it('lo que no corresponde se ignora, nunca falla', () => {
    expect(pedido({ origen: 'otro', clase: 'rara', cuales: 'todas' })).toEqual({
      cursor: null,
      tamano: 50,
    })
    // Un origen que quien mira no tiene entre sus opciones tampoco filtra.
    expect(pedido({ origen: '2d9c4b20-3e4f-4071-8cbd-2e3f4a5b6c7d' })).toEqual({
      cursor: null,
      tamano: 50,
    })
  })

  it('con un solo origen visible, ?origen= de ese origen filtra y otro no', () => {
    expect(pedido({ origen: A }, [origenes[0]!])).toEqual({ origenId: A, cursor: null, tamano: 50 })
    expect(pedido({ origen: B }, [origenes[0]!])).toEqual({ cursor: null, tamano: 50 })
  })

  it('lee el vehículo si es un guid y lo ignora si no', () => {
    const valores = leerFiltros(esquemaDelListado(), {})
    const de = (vehiculo: string | undefined) =>
      pedidoDelListado(valores, { cursor: null, tamano: 50, vehiculo })
    expect(de(B)).toEqual({ vehiculoId: B, cursor: null, tamano: 50 })
    expect(de('no-es-un-guid')).toEqual({ cursor: null, tamano: 50 })
    expect(de(undefined)).toEqual({ cursor: null, tamano: 50 })
    expect(de('')).toEqual({ cursor: null, tamano: 50 })
  })

  it('lee el lead si es un guid y lo ignora si no; con el vehículo, los dos', () => {
    const valores = leerFiltros(esquemaDelListado(), {})
    const de = (lead: string | undefined, vehiculo?: string) =>
      pedidoDelListado(valores, { cursor: null, tamano: 50, lead, vehiculo })
    expect(de(A)).toEqual({ leadId: A, cursor: null, tamano: 50 })
    expect(de(A, B)).toEqual({ leadId: A, vehiculoId: B, cursor: null, tamano: 50 })
    expect(de('no-es-un-guid')).toEqual({ cursor: null, tamano: 50 })
    expect(de(undefined)).toEqual({ cursor: null, tamano: 50 })
    expect(de('')).toEqual({ cursor: null, tamano: 50 })
  })

  it('conserva el cursor y el tamaño', () => {
    const cursor = {
      instante: '2026-11-05T10:00:00.123456+00:00',
      id: A,
      sentido: 'siguiente' as const,
    }
    expect(pedidoDelListado(leerFiltros(esquemaDelListado(), {}), { cursor, tamano: 10 })).toEqual({
      cursor,
      tamano: 10,
    })
  })
})

const concesiones = (...datos: [Concesion['clave'], string | null][]): Permisos =>
  datos.map(([clave, origenId]) => ({ clave, origenId, alcance: 'todos' }))

describe('origenParaNueva', () => {
  const activos = [
    { id: A, activo: true },
    { id: B, activo: true },
  ]
  const todo = concesiones(['cotizaciones.ver', null], ['cotizaciones.crear', null])

  it('el origen del filtro si se cotiza en él', () => {
    expect(origenParaNueva(todo, activos, B)).toBe(B)
  })

  it('si no hay filtro o no se cotiza en él, el primero donde se cotiza', () => {
    expect(origenParaNueva(todo, activos, undefined)).toBe(A)
    const soloB = concesiones(['cotizaciones.ver', null], ['cotizaciones.crear', B])
    expect(origenParaNueva(soloB, activos, A)).toBe(B)
  })

  it('un origen desactivado no se cotiza', () => {
    expect(
      origenParaNueva(
        todo,
        [
          { id: A, activo: false },
          { id: B, activo: true },
        ],
        A,
      ),
    ).toBe(B)
  })

  it('sin dónde cotizar, nulo', () => {
    expect(origenParaNueva(concesiones(['cotizaciones.ver', null]), activos, A)).toBeNull()
  })
})

describe('la búsqueda dentro de un lead (`?lead=`)', () => {
  it('dentro de un lead alcanzan 2 caracteres (como la lupa de su ficha); sin un lead válido, el mínimo de siempre', () => {
    const de = (q: string, lead: string | undefined) =>
      pedidoDelListado(leerFiltros(esquemaDelListado({ lead }), { q }), {
        cursor: null,
        tamano: 50,
        lead,
      })
    expect(de('ab', A)).toEqual({ texto: 'ab', leadId: A, cursor: null, tamano: 50 })
    expect(de('a', A)).toEqual({ leadId: A, cursor: null, tamano: 50 })
    expect(de('ab', 'no-es-un-guid')).toEqual({ cursor: null, tamano: 50 })
    expect(de('ab', undefined)).toEqual({ cursor: null, tamano: 50 })
    expect(minimoDelListado(A)).toBe(MINIMO_DE_BUSQUEDA_EN_UN_LEAD)
    expect(minimoDelListado('no-es-un-guid')).toBe(MINIMO_DE_BUSQUEDA_DE_COTIZACIONES)
    expect(esquemaDelListado({ lead: A }).busqueda?.minimo).toEqual({
      letras: 2,
      numerosLibres: true,
      aviso: 'Escribe 2 o más',
    })
  })

  it('dentro de un lead no promete cliente ni autor: su ruta busca número, título o vehículo', () => {
    expect(esquemaDelListado({ lead: A }).busqueda).toMatchObject({
      etiqueta: 'Buscar por número, título o vehículo',
      marcador: 'Número, título o vehículo',
    })
    expect(queBuscaElListado(A)).toBe('número, título o vehículo')
    expect(queBuscaElListado('no-es-un-guid')).toBe('número, título, cliente, vehículo o autor')
  })
})
