import 'server-only'
import type { EntradaDelListado, PaginaAgrupada } from '../../entities/listado/grupos-del-listado'
import type {
  FilaDelListado,
  OrdenDelListado,
  PaginaDelListado,
  PedidoDelListado,
} from '../../entities/listado/listado'
import { ok, type Resultado } from '@/shared/lib/errores'
import { leerPorTramos, type LectorDeTramo } from '@/shared/lib/filtros/tramos'
import { getListadoDeCotizaciones } from './listado'
import {
  conLaCortada,
  getListadoPorVehiculo,
  leerEntradasPorVehiculo,
} from './listado-por-vehiculo'

// La página del listado como la pide su modo (`docs/UX.md` › «Filtrar | Ordenar»): si los filtros filtran, la de siempre; si ordenan (`pedido.ordena`), primero las que
// cumplen la clase y «Mías» y después el resto (`p_cumplen`), cada tramo por sus índices de siempre y en su orden: a lo sumo dos lecturas, en serie. El origen, el
// vehículo, el lead y la búsqueda quitan en los dos tramos. `orden` dice cuántas de la página cumplen; nulo si filtra.
type ConOrden<P> = P & { orden: OrdenDelListado | null }

// Lo que dice un tramo que se quedó en su tope de recorrido.
type Corte = { seguir: string }

export async function getListadoConOrden(
  pedido: PedidoDelListado,
): Promise<Resultado<ConOrden<PaginaDelListado>>> {
  if (pedido.ordena !== true) {
    const leida = await getListadoDeCotizaciones(pedido)
    return leida.ok ? ok({ ...leida.data, orden: null }) : leida
  }
  // Con búsqueda, las dos lecturas nombran a los mismos clientes, vehículos y personas: si una se pasó del tope, la página lo dice.
  let acotada = false
  const tramo =
    (cumplen: boolean): LectorDeTramo<FilaDelListado, Corte> =>
    async (pagina) => {
      const leida = await getListadoDeCotizaciones({ ...pedido, ...pagina, cumplen })
      if (!leida.ok) {
        return leida
      }
      acotada ||= leida.data.acotada
      return ok({ ...leida.data, recorrido: null })
    }
  const leida = await leerPorTramos({
    cursor: pedido.cursor,
    tamano: pedido.tamano,
    leer: { cumplen: tramo(true), resto: tramo(false) },
    claves: { instanteDe: (fila) => fila.creadoEn, idDe: (fila) => fila.id },
  })
  if (!leida.ok) {
    return leida
  }
  const { filas, siguiente, anterior, cumplen } = leida.data
  return ok({ filas, siguiente, anterior, acotada, orden: { cumplen } })
}

// La agrupada: un vehículo va con las que cumplen si alguna de las suyas cumple, y si no, en el resto (la base lo decide): nunca en los dos. Si un tramo se quedó en su
// tope, «Seguir buscando» vuelve a ese tramo.
export async function getListadoPorVehiculoConOrden(
  pedido: PedidoDelListado,
): Promise<Resultado<ConOrden<PaginaAgrupada<FilaDelListado>>>> {
  if (pedido.ordena !== true) {
    const leida = await getListadoPorVehiculo(pedido)
    return leida.ok ? ok({ ...leida.data, orden: null }) : leida
  }
  const tramo =
    (cumplen: boolean): LectorDeTramo<EntradaDelListado<FilaDelListado>, Corte> =>
    async (pagina) => {
      const leida = await leerEntradasPorVehiculo({ ...pedido, ...pagina, cumplen })
      if (!leida.ok) {
        return leida
      }
      const { cortada, ...entradas } = leida.data
      return ok({ ...entradas, recorrido: cortada === null ? null : { seguir: cortada } })
    }
  const leida = await leerPorTramos({
    cursor: pedido.cursor,
    tamano: pedido.tamano,
    leer: { cumplen: tramo(true), resto: tramo(false) },
    claves: { instanteDe: (entrada) => entrada.ordenEn, idDe: (entrada) => entrada.ordenId },
  })
  if (!leida.ok) {
    return leida
  }
  const { filas, siguiente, anterior, recorrido, cumplen } = leida.data
  return ok(
    conLaCortada(
      { filas, siguiente, anterior, cortada: recorrido?.seguir ?? null, orden: { cumplen } },
      pedido.cursor,
    ),
  )
}
