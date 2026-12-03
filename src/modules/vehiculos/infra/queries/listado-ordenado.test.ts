// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { leerCursor } from '@/shared/lib/paginacion'
import { leerCursorDelCierre } from '../../entities/cursor-del-cierre'
import type { Condicion } from '../../entities/filtros'

vi.mock('server-only', () => ({}))

// Una base falsa: cada grupo tiene sus filas, ya en su orden, y la RPC las devuelve como la de verdad: desde el cursor, con la de más y dadas vuelta hacia atrás.
type Argumentos = {
  p_tamano: number
  p_orden: string
  p_cumplen?: boolean
  p_cursor_id?: string
  p_cursor_tramo?: number
  p_hacia_atras: boolean
}
type Fila = { id: string }
const llamadas: [string, Argumentos][] = []
let grupos: Record<'cumplen' | 'resto', Fila[]> = { cumplen: [], resto: [] }
let falla: { code: string; hint?: string; message: string } | null = null

function responder(p: Argumentos): { data: unknown; error: unknown } {
  if (falla !== null) {
    return { data: null, error: falla }
  }
  if (
    (p.p_orden === 'cierre' && p.p_cursor_id !== undefined) !==
    (p.p_cursor_tramo !== undefined)
  ) {
    return { data: null, error: { code: '22023', hint: 'cursor', message: 'incompleto' } }
  }
  const filas = p.p_cumplen === false ? grupos.resto : grupos.cumplen
  const aca = filas.findIndex((una) => una.id === p.p_cursor_id)
  // Un id que no es de ninguna fila, hacia atrás, es el final del grupo.
  const antes = aca === -1 ? filas : filas.slice(0, aca)
  const delLado = p.p_hacia_atras ? antes.toReversed() : filas.slice(aca + 1)
  return { data: delLado.slice(0, p.p_tamano + 1), error: null }
}
vi.mock('@/shared/lib/supabase/server', () => ({
  createClient: vi.fn(() =>
    Promise.resolve({
      rpc: (nombre: string, argumentos: Argumentos) => {
        llamadas.push([nombre, argumentos])
        return Promise.resolve(responder(argumentos))
      },
    }),
  ),
}))

import { getInventarioConOrden } from './listado-ordenado'

const ORIGEN = '00000000-0000-4000-8000-0000000000aa'
const CONDICIONES: Condicion[] = [
  { tipo: 'columna_rango', columna: 'anio', min: 2020, max: null },
  { tipo: 'situacion_fuera_de', valores: ['no_ganada'] },
]
const id = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`
const alta = (i: number) => `2026-03-01T12:00:${String(59 - i).padStart(2, '0')}.000001+00:00`
const cierre = (i: number) => `2026-12-05T12:00:${String(i).padStart(2, '0')}.000001+00:00`

const fila = (i: number, extra: Record<string, unknown> = {}) => ({
  id: id(i),
  numero: i,
  origen_id: ORIGEN,
  titulo: `Vehículo ${String(i)}`,
  marca: null,
  modelo: null,
  anio: null,
  vin: null,
  lote: null,
  plataforma: null,
  url_origen: null,
  precio: null,
  precio_negociable: null,
  acepta_permuta: null,
  placado: null,
  kilometraje: null,
  categoria_id: null,
  fase_id: null,
  atributos: {},
  lead_id: null,
  publicado_web: false,
  destacado_web: false,
  precio_web: null,
  precio_web_hasta: null,
  precio_web_nota: null,
  limpieza_el: null,
  portada_ruta: null,
  creado_por: null,
  creado_en: alta(i),
  actualizado_en: alta(i),
  ...extra,
})
const viva = (i: number) => fila(i, { situacion: 'en_subasta', cierre_subasta_en: cierre(i) })
const sinFecha = (i: number) => fila(i, { situacion: 'en_subasta', cierre_subasta_en: null })

type Pedido = Parameters<typeof getInventarioConOrden>[0]

async function leer(extra: Partial<Pedido> = {}) {
  const leida = await getInventarioConOrden({
    fuente: 'vehiculos_inventario',
    origenId: ORIGEN,
    condiciones: CONDICIONES,
    ordena: true,
    cursor: null,
    tamano: 2,
    ...extra,
  })
  if (!leida.ok) throw new Error(leida.error.mensaje)
  return leida.data
}

// Todas las páginas hacia adelante y, desde la última, todas hacia atrás: los números de cada una y cuántas cumplen.
async function recorrer(orden: 'reciente' | 'cierre') {
  const cursorDe = orden === 'cierre' ? leerCursorDelCierre : leerCursor
  const deUna = (pagina: Awaited<ReturnType<typeof leer>>) => ({
    numeros: pagina.filas.map((una) => una.numero),
    cumplen: pagina.porFiltros?.cumplen,
  })
  let pagina = await leer({ orden })
  const ida = [deUna(pagina)]
  while (pagina.siguiente !== null) {
    pagina = await leer({ orden, cursor: cursorDe(pagina.siguiente) })
    ida.push(deUna(pagina))
  }
  const vuelta: typeof ida = []
  while (pagina.anterior !== null) {
    pagina = await leer({ orden, cursor: cursorDe(pagina.anterior) })
    vuelta.unshift(deUna(pagina))
  }
  return { ida, vuelta }
}

beforeEach(() => {
  llamadas.length = 0
  falla = null
  grupos = { cumplen: [], resto: [] }
})

describe('getInventarioConOrden', () => {
  it('si los filtros filtran, la lectura de siempre: una, sin decir el grupo', async () => {
    grupos.cumplen = [fila(1)]
    const pagina = await leer({ ordena: false })
    expect(pagina.porFiltros).toBeNull()
    expect(llamadas).toHaveLength(1)
    expect(llamadas[0]?.[1].p_cumplen).toBeUndefined()
  })

  it('los dos grupos van por la función, también para quien lee la tabla', async () => {
    grupos = { cumplen: [fila(1)], resto: [fila(2)] }
    await leer({ fuente: 'vehiculos' })
    expect(llamadas.map(([nombre, p]) => [nombre, p.p_cumplen])).toEqual([
      ['vehiculos_inventario', true],
      ['vehiculos_inventario', false],
    ])
  })

  it('más recientes: primero los que cumplen y después el resto, ida y vuelta sin repetir ni saltear', async () => {
    grupos = { cumplen: [2, 4, 6].map((i) => fila(i)), resto: [1, 3, 5, 7].map((i) => fila(i)) }
    const { ida, vuelta } = await recorrer('reciente')
    expect(ida).toEqual([
      { numeros: [2, 4], cumplen: 2 },
      { numeros: [6, 1], cumplen: 1 },
      { numeros: [3, 5], cumplen: 0 },
      { numeros: [7], cumplen: 0 },
    ])
    expect(vuelta).toEqual(ida.slice(0, -1))
  })

  it('por el cierre: cada grupo por sus tramos, ida y vuelta, y cada cursor con su tramo una sola vez', async () => {
    grupos = {
      cumplen: [viva(1), sinFecha(2), fila(3)],
      resto: [viva(4), viva(5), sinFecha(6), fila(7)],
    }
    const { ida, vuelta } = await recorrer('cierre')
    expect(ida).toEqual([
      { numeros: [1, 2], cumplen: 2 },
      { numeros: [3, 4], cumplen: 1 },
      { numeros: [5, 6], cumplen: 0 },
      { numeros: [7], cumplen: 0 },
    ])
    expect(vuelta).toEqual(ida.slice(0, -1))
    const primera = await leer({ orden: 'cierre', tamano: 4 })
    expect(primera.siguiente?.split('~')).toHaveLength(2)
    expect(leerCursorDelCierre(primera.siguiente)).toEqual({
      tramo: 0,
      instante: cierre(4),
      id: id(4),
      sentido: 'siguiente',
      cumple: false,
    })
  })

  it('por el cierre, volver del resto a los que cumplen empieza por el final del último tramo', async () => {
    grupos = { cumplen: [viva(1), fila(2)], resto: [viva(3), fila(4)] }
    const segunda = await leer({
      orden: 'cierre',
      cursor: leerCursorDelCierre((await leer({ orden: 'cierre' })).siguiente),
    })
    llamadas.length = 0
    await leer({ orden: 'cierre', cursor: leerCursorDelCierre(segunda.anterior) })
    expect(llamadas.map(([, p]) => [p.p_cumplen, p.p_cursor_tramo, p.p_hacia_atras])).toEqual([
      [false, 0, true],
      [true, 2, true],
    ])
  })

  it('si la base rechaza los filtros, lo dice: nunca otra lista por la tabla', async () => {
    falla = { code: '22023', hint: 'filtros', message: 'Los filtros no son válidos.' }
    const leida = await getInventarioConOrden({
      fuente: 'vehiculos',
      origenId: ORIGEN,
      condiciones: CONDICIONES,
      ordena: true,
      cursor: null,
      tamano: 2,
    })
    expect(leida.ok).toBe(false)
    if (!leida.ok) expect(leida.error.mensaje).toContain('ordenar el inventario por estos filtros')
    expect(llamadas).toHaveLength(1)
  })
})
