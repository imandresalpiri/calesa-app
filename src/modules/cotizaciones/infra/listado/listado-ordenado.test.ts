import { beforeEach, describe, expect, it, vi } from 'vitest'
import { leerCursor } from '@/shared/lib/paginacion'

vi.mock('server-only', () => ({}))

// Una base falsa: cada tramo tiene sus filas (de la más nueva a la más vieja) y la RPC las devuelve como la de verdad, por cursor y con la de más.
type Argumentos = {
  p_tamano: number
  p_cumplen?: boolean
  p_cursor_en?: string
  p_cursor_id?: string
  p_hacia_atras: boolean
}
type Fila = { creado_en: string; orden_en?: string; tipo?: string }
const llamadas: [string, Argumentos][] = []
let tramos: Record<'cumplen' | 'resto', Fila[]> = { cumplen: [], resto: [] }
let falla: boolean | null = null

function responder(p: Argumentos): { data: unknown; error: unknown } {
  if (falla !== null && p.p_cumplen === falla) {
    return { data: null, error: { code: 'XX000', message: 'se cayó' } }
  }
  const filas = p.p_cumplen === false ? tramos.resto : tramos.cumplen
  const desde = p.p_cursor_en
  const delLado = filas.filter((fila) => {
    const instante = fila.orden_en ?? fila.creado_en
    return desde === undefined || (p.p_hacia_atras ? instante > desde : instante < desde)
  })
  return {
    data: (p.p_hacia_atras ? delLado.toReversed() : delLado).slice(0, p.p_tamano + 1),
    error: null,
  }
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

import type {
  OrdenDelListado,
  PaginaDelListado,
  PedidoDelListado,
} from '../../entities/listado/listado'
import { getListadoConOrden, getListadoPorVehiculoConOrden } from './listado-ordenado'

const ORIGEN = '00000000-0000-4000-8000-0000000000aa'
const id = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`
const instante = (i: number) => `2026-03-01T12:00:${String(59 - i).padStart(2, '0')}.000001+00:00`
const fila = (i: number, extra: Record<string, unknown> = {}) => ({
  id: id(i),
  numero: 1000 + i,
  origen_id: ORIGEN,
  lead_id: null,
  vehiculo_id: null,
  creado_por: id(99),
  clase: 'preventa',
  estado: 'activa',
  titulo: null,
  total_base: 10,
  moneda_mostrar: null,
  creado_en: instante(i),
  vence_el: '2026-03-08',
  vencida: false,
  privada: false,
  ...extra,
})
const suelta = (i: number) => ({
  tipo: 'suelta',
  orden_en: instante(i),
  orden_id: id(i),
  grupo_n: null,
  ...fila(i),
})
const cortada = (i: number) => ({
  tipo: 'cortada',
  orden_en: instante(i),
  orden_id: id(i),
  creado_en: instante(i),
})

type PaginaConOrden = PaginaDelListado & { orden: OrdenDelListado | null }

const pedido = (extra: Partial<PedidoDelListado> = {}): PedidoDelListado => ({
  mias: true,
  ordena: true,
  cursor: null,
  tamano: 2,
  ...extra,
})
async function leer<T>(lectura: Promise<{ ok: true; data: T } | { ok: false; error: unknown }>) {
  const leida = await lectura
  if (!leida.ok) throw new Error('debía leer')
  return leida.data
}

beforeEach(() => {
  llamadas.length = 0
  falla = null
  tramos = { cumplen: [], resto: [] }
})

describe('getListadoConOrden', () => {
  it('si los filtros filtran, la lectura de siempre: una, sin tramo y sin orden', async () => {
    tramos.cumplen = [fila(1)]
    const pagina = await leer(getListadoConOrden({ mias: true, cursor: null, tamano: 2 }))
    expect(pagina.orden).toBeNull()
    expect(llamadas).toHaveLength(1)
    expect(llamadas[0]?.[1].p_cumplen).toBeUndefined()
  })

  it('primero las que cumplen y después el resto, ida y vuelta sin repetir ni saltear', async () => {
    tramos = { cumplen: [2, 4, 6].map((i) => fila(i)), resto: [1, 3, 5, 7].map((i) => fila(i)) }
    const numeros: number[][] = []
    const cumplen: (number | undefined)[] = []
    let cursor: string | null = null
    const anteriores: (string | null)[] = []
    for (let i = 0; i < 4; i++) {
      const pagina: PaginaConOrden = await leer(
        getListadoConOrden(pedido({ cursor: leerCursor(cursor) })),
      )
      numeros.push(pagina.filas.map((una) => una.numero - 1000))
      cumplen.push(pagina.orden?.cumplen)
      anteriores.push(pagina.anterior)
      cursor = pagina.siguiente
    }
    expect(numeros).toEqual([[2, 4], [6, 1], [3, 5], [7]])
    expect(cumplen).toEqual([2, 1, 0, 0])
    expect(cursor).toBeNull()
    const vuelta = await leer(
      getListadoConOrden(pedido({ cursor: leerCursor(anteriores[2] ?? null) })),
    )
    expect(vuelta.filas.map((una) => una.numero - 1000)).toEqual([6, 1])
    expect(vuelta.orden).toEqual({ cumplen: 1 })
  })

  it('con búsqueda, acotada si cualquiera de las dos lecturas se pasó del tope', async () => {
    tramos = { cumplen: [fila(1)], resto: [fila(2, { acotada: true })] }
    const pagina = await leer(getListadoConOrden(pedido({ texto: 'garcia' })))
    expect(llamadas.map(([nombre]) => nombre)).toEqual([
      'cotizaciones_buscar',
      'cotizaciones_buscar',
    ])
    expect(pagina.acotada).toBe(true)
  })

  it('si falla una de las dos lecturas, falla la página', async () => {
    tramos = { cumplen: [fila(1)], resto: [fila(2)] }
    falla = false
    expect((await getListadoConOrden(pedido())).ok).toBe(false)
  })
})

describe('getListadoPorVehiculoConOrden', () => {
  it('une los dos tramos por la cotización que ordena cada entrada', async () => {
    tramos = { cumplen: [suelta(5)], resto: [suelta(1), suelta(2)] }
    const pagina = await leer(getListadoPorVehiculoConOrden(pedido()))
    expect(pagina.filas.map((una) => una.ordenId)).toEqual([id(5), id(1)])
    expect(pagina.orden).toEqual({ cumplen: 1 })
    expect(pagina.cortada).toBeNull()
    expect(leerCursor(pagina.siguiente)).toEqual({
      instante: instante(1),
      id: id(1),
      sentido: 'siguiente',
      cumple: false,
    })
  })

  it('si el tramo de las que cumplen se quedó en su tope, el resto no empieza y «Seguir buscando» vuelve a ese tramo', async () => {
    tramos = { cumplen: [suelta(1), cortada(9)], resto: [suelta(2)] }
    const pagina = await leer(getListadoPorVehiculoConOrden(pedido({ tamano: 5 })))
    expect(pagina.filas).toHaveLength(1)
    expect(leerCursor(pagina.cortada)).toEqual({
      instante: instante(9),
      id: id(9),
      sentido: 'siguiente',
      cumple: true,
    })
    expect(pagina.siguiente).toBe(pagina.cortada)
    expect(llamadas).toHaveLength(1)
  })

  it('una cortada del resto sin filas sigue en el resto', async () => {
    tramos = { cumplen: [], resto: [cortada(9)] }
    const pagina = await leer(getListadoPorVehiculoConOrden(pedido({ tamano: 5 })))
    expect(pagina.filas).toEqual([])
    expect(leerCursor(pagina.cortada)?.cumple).toBe(false)
    expect(pagina.siguiente).toBe(pagina.cortada)
  })
})
