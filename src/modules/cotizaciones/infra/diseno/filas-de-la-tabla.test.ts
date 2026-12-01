import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'
import type { Database } from '@/shared/types/database.types'
import { MAXIMO_DE_FILAS_PARA_EL_LIVE } from '../../entities/diseno'
import { leerFilasDeLaTabla, SIN_LEER_LAS_FILAS } from './filas-de-la-tabla'

const TABLA = '22222222-2222-4222-8222-222222222222'
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const CURSOR = /^orden\.gt\.(-?\d+),and\(orden\.eq\.-?\d+,id\.gt\.([0-9a-f-]+)\)$/

type Fila = { id: string; tabla_id: string; activa: boolean; orden: number; valores: unknown }
type Pedido = { cursor: string | null; limite: number | null }

// Un PostgREST de juguete: `eq`, el `or` del cursor `(orden, id)`, `order` por orden e id y `limit`, recortado a `maxRows` aunque se pida más.
function clienteSimulado(filas: Fila[], maxRows = 1000) {
  const pedidos: Pedido[] = []
  const cliente = {
    from: () => {
      const pedido: Pedido = { cursor: null, limite: null }
      pedidos.push(pedido)
      let quedan = [...filas]
      const constructor = {
        select: () => constructor,
        eq: (columna: keyof Fila, valor: unknown) => {
          quedan = quedan.filter((f) => f[columna] === valor)
          return constructor
        },
        or: (condicion: string) => {
          pedido.cursor = condicion
          const [, orden, ultimo] = CURSOR.exec(condicion) ?? []
          quedan = quedan.filter(
            (f) => f.orden > Number(orden) || (f.orden === Number(orden) && f.id > String(ultimo)),
          )
          return constructor
        },
        order: () => constructor,
        limit: (n: number) => {
          pedido.limite = n
          return constructor
        },
        then: (resolver: (r: { data: unknown; error: unknown }) => unknown) => {
          const ordenadas = quedan.sort((a, b) => a.orden - b.orden || (a.id < b.id ? -1 : 1))
          const tope = Math.min(pedido.limite ?? maxRows, maxRows)
          return Promise.resolve(resolver({ data: ordenadas.slice(0, tope), error: null }))
        },
      }
      return constructor
    },
  }
  return { cliente: cliente as unknown as SupabaseClient<Database>, pedidos }
}

// `cuantas` filas activas, con órdenes que se repiten de a dos (el id desempata) y desordenadas; más una inactiva y una de otra tabla.
const filasDe = (cuantas: number): Fila[] => [
  ...Array.from({ length: cuantas }, (_, n) => ({
    id: id(1_000_000 + n),
    tabla_id: TABLA,
    activa: true,
    orden: Math.floor(n / 2),
    valores: { n },
  })).reverse(),
  { id: id(1), tabla_id: TABLA, activa: false, orden: 0, valores: { n: -1 } },
  { id: id(2), tabla_id: id(9), activa: true, orden: 0, valores: { n: -2 } },
]

const enOrden = (n: number) => Array.from({ length: n }, (_, i) => ({ n: i }))

describe('leerFilasDeLaTabla: las filas activas de la tabla, por cursor, hasta el tope + 1', () => {
  it('con 1.500 filas: 3 pedidos (el último vacío), cada uno desde la última leída, sin repetir ni saltar', async () => {
    const { cliente, pedidos } = clienteSimulado(filasDe(1500))
    const leida = await leerFilasDeLaTabla(cliente, TABLA)
    expect(leida).toEqual({ ok: true, data: { filas: enOrden(1500), hayMas: false } })
    expect(pedidos.map((p) => p.limite)).toEqual([1000, 1000, 501])
    expect(pedidos[0]?.cursor).toBeNull()
    expect(pedidos[1]?.cursor).toBe(
      'orden.gt.499,and(orden.eq.499,id.gt.00000000-0000-4000-8000-000001000999)',
    )
  })

  it('una página corta del despliegue (`max_rows`) no es el final: sigue hasta una vacía', async () => {
    const { cliente, pedidos } = clienteSimulado(filasDe(30), 10)
    const leida = await leerFilasDeLaTabla(cliente, TABLA)
    expect(leida.ok && leida.data.filas).toEqual(enOrden(30))
    expect(pedidos).toHaveLength(4)
  })

  it('con el tope justo, todas; con una más, ninguna y `hayMas`', async () => {
    const justo = await leerFilasDeLaTabla(
      clienteSimulado(filasDe(MAXIMO_DE_FILAS_PARA_EL_LIVE)).cliente,
      TABLA,
    )
    expect(justo.ok && justo.data.filas).toHaveLength(MAXIMO_DE_FILAS_PARA_EL_LIVE)
    const { cliente, pedidos } = clienteSimulado(filasDe(MAXIMO_DE_FILAS_PARA_EL_LIVE + 1))
    expect(await leerFilasDeLaTabla(cliente, TABLA)).toEqual({
      ok: true,
      data: { filas: [], hayMas: true },
    })
    expect(pedidos.map((p) => p.limite)).toEqual([1000, 1000, 1])
  })

  it('una fila que no se lee tumba la lista; un id que no es guid no pide nada', async () => {
    const malas = clienteSimulado([{ ...filasDe(1)[0]!, valores: 'no' }])
    expect(await leerFilasDeLaTabla(malas.cliente, TABLA)).toMatchObject({
      ok: false,
      error: { mensaje: SIN_LEER_LAS_FILAS },
    })
    const ninguno = clienteSimulado(filasDe(1))
    expect(await leerFilasDeLaTabla(ninguno.cliente, 'x')).toMatchObject({ ok: false })
    expect(ninguno.pedidos).toHaveLength(0)
  })
})
