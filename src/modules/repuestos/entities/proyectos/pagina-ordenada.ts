// La página de `/repuestos` como la pide su modo (`docs/UX.md` › «Filtrar | Ordenar»). Si el estado filtra, la de siempre; si ordena, primero los proyectos de ese estado y después los
// del otro, cada tramo en el orden elegido (por `numero` descendente o «AP más próximo»): a lo sumo dos lecturas, en serie. El cursor dice en qué tramo va («c40», «r40») y sólo camina
// hacia adelante, como el de siempre. Puro: quien llama pone cómo se lee un estado. No usa `leerPorTramos()`: ese cursor es de instante e id, y este es un número.
import { ok, type Resultado } from '@/shared/lib/errores'
import {
  cursorDespuesDe,
  escribirCursorDelListado,
  leerCursorDelListado,
  type CursorDeProyectos,
  type FilaDeProyecto,
  type PaginaDeProyectos,
  type PedidoDeLaPagina,
  type PedidoDelListado,
} from './listado'

export type CursorOrdenado = { cumple: boolean; cursor: CursorDeProyectos }

/** `?cursor=` de una lista que ordena; uno del otro modo, o cualquier otra cosa, es la primera página. */
export function leerCursorOrdenado(
  texto: string | null,
  orden: 'ap' | null = null,
): CursorOrdenado | null {
  const tramo = texto?.charAt(0)
  const cursor = leerCursorDelListado(texto?.slice(1), orden)
  return cursor !== null && (tramo === 'c' || tramo === 'r')
    ? { cumple: tramo === 'c', cursor }
    : null
}

export function escribirCursorOrdenado({ cumple, cursor }: CursorOrdenado): string {
  return `${cumple ? 'c' : 'r'}${escribirCursorDelListado(cursor)}`
}

// Con dos estados, los que no cumplen son los del otro.
export function estadoDelResto(estado: 'abiertos' | 'cerrados'): 'abiertos' | 'cerrados' {
  return estado === 'abiertos' ? 'cerrados' : 'abiertos'
}

// Cuántas filas de la página, las primeras, cumplen los filtros.
export type OrdenDelListado = { cumplen: number }

export type PaginaDelListado = {
  filas: FilaDeProyecto[]
  // Lo que va en `?cursor=` para seguir; nulo = no hay más.
  siguiente: string | null
  // Nulo si los filtros filtran.
  orden: OrdenDelListado | null
}

type Lector = (pedido: PedidoDelListado) => Promise<Resultado<PaginaDeProyectos>>

type PedidoOrdenado = Omit<PedidoDelListado, 'estado' | 'cursor'> & {
  estado: 'abiertos' | 'cerrados'
  cursor: CursorOrdenado | null
}

// Desde el tramo que no cumple: sólo queda ese.
async function delResto(
  leer: Lector,
  pedido: PedidoDelListado,
): Promise<Resultado<PaginaDelListado>> {
  const leida = await leer(pedido)
  if (!leida.ok) {
    return leida
  }
  const { filas, siguiente } = leida.data
  return ok({
    filas,
    siguiente:
      siguiente === null ? null : escribirCursorOrdenado({ cumple: false, cursor: siguiente }),
    orden: { cumplen: 0 },
  })
}

async function paginaOrdenada(
  leer: Lector,
  { cursor, estado, ...pedido }: PedidoOrdenado,
): Promise<Resultado<PaginaDelListado>> {
  const resto = { ...pedido, estado: estadoDelResto(estado) }
  if (cursor?.cumple === false) {
    return delResto(leer, { ...resto, cursor: cursor.cursor })
  }
  const leida = await leer({ ...pedido, estado, cursor: cursor?.cursor ?? null })
  if (!leida.ok) {
    return leida
  }
  const { filas, siguiente } = leida.data
  const orden = { cumplen: filas.length }
  const seguirEnLosQueCumplen = (cursor: CursorDeProyectos) =>
    escribirCursorOrdenado({ cumple: true, cursor })
  if (siguiente !== null) {
    return ok({ filas, siguiente: seguirEnLosQueCumplen(siguiente), orden })
  }
  const faltan = pedido.tamano - filas.length
  const ultima = filas[filas.length - 1]
  // Con la página justa, una sola fila del resto (que no se muestra) dice si hay algo más allá: la que sigue empieza en los que cumplen y pasa sola al resto.
  const delOtro = await delResto(leer, { ...resto, cursor: null, tamano: Math.max(faltan, 1) })
  if (!delOtro.ok) {
    return delOtro
  }
  if (faltan <= 0) {
    const hayMas = delOtro.data.filas.length > 0 && ultima !== undefined
    return ok({
      filas,
      siguiente: hayMas ? seguirEnLosQueCumplen(cursorDespuesDe(ultima, pedido.orden)) : null,
      orden,
    })
  }
  return ok({
    filas: [...filas, ...delOtro.data.filas],
    siguiente: delOtro.data.siguiente,
    orden,
  })
}

/** La página del listado: la de siempre, u ordenada por el estado. «Todos» no separa a nadie: nunca ordena. */
export async function leerLaPagina(
  leer: Lector,
  { cursor, ordena, estado, ...pedido }: PedidoDeLaPagina,
): Promise<Resultado<PaginaDelListado>> {
  if (ordena && estado !== null) {
    return paginaOrdenada(leer, {
      ...pedido,
      estado,
      cursor: leerCursorOrdenado(cursor, pedido.orden),
    })
  }
  const leida = await leer({
    ...pedido,
    estado,
    cursor: leerCursorDelListado(cursor, pedido.orden),
  })
  if (!leida.ok) {
    return leida
  }
  const { filas, siguiente } = leida.data
  return ok({
    filas,
    siguiente: siguiente === null ? null : escribirCursorDelListado(siguiente),
    orden: null,
  })
}
