// Una página de una lista que ordena por sus filtros (`?modo=ordenar`), en dos tramos: primero los que cumplen y después el resto, cada uno en el
// orden que la lista ya tiene. Es `(cumple desc, <orden de hoy>)` sin pedirle a la base que ordene por algo calculado: cada tramo es una lectura por
// cursor de las de siempre, con su índice, y esto las une. Puro: quien llama pone cómo se lee cada tramo. Sólo de servidor: se importa por su ruta,
// no por el barril (que viaja al navegador).
import { ok, type Resultado } from '../errores'
import {
  codificarCursor,
  leerCursor,
  type ClavesDelCursor,
  type Cursor,
  type Pagina,
  type Sentido,
} from '../paginacion'

// Lo que una lista dice cuando se quedó en el tope de lo que recorre: el cursor con el que se sigue buscando.
type ConSeguir = { seguir: string }

export type PaginaDeTramo<Fila, Recorrido extends ConSeguir> = Pagina<Fila> & {
  recorrido: Recorrido | null
}

// `cursor` nulo = desde el principio de ese tramo.
export type LectorDeTramo<Fila, Recorrido extends ConSeguir> = (pedido: {
  cursor: Cursor | null
  tamano: number
}) => Promise<Resultado<PaginaDeTramo<Fila, Recorrido>>>

// Las primeras `cumplen` filas cumplen los filtros; las demás son del resto.
export type PaginaPorTramos<Fila, Recorrido extends ConSeguir> = PaginaDeTramo<Fila, Recorrido> & {
  cumplen: number
}

type Tramo = 'cumplen' | 'resto'

type Pedido<Fila, Recorrido extends ConSeguir> = {
  cursor: Cursor | null
  tamano: number
  leer: Record<Tramo, LectorDeTramo<Fila, Recorrido>>
  // De qué columna sale el cursor de una fila (la que ordena la lista).
  claves: ClavesDelCursor<Fila>
}

// El final de un tramo leído hacia atrás: antes que cualquier fila.
const DESDE_EL_FINAL: Cursor = {
  instante: '0001-01-01T00:00:00Z',
  id: '00000000-0000-0000-0000-000000000000',
  sentido: 'anterior',
}

// Un cursor que no es del modo en que se lee la lista (un enlace viejo, una URL escrita a mano) es la primera página. El que vale sale tal cual, con lo
// que su lista le sume (el tramo del orden por cierre del inventario).
export function cursorDelModo<C extends Cursor>(cursor: C | null, ordena: boolean): C | null {
  return cursor !== null && (cursor.cumple !== undefined) === ordena ? cursor : null
}

// ¿Quedan filas de ese tramo hacia ese lado? Si se quedó en su tope, puede haberlas.
function hayMas<Fila, Recorrido extends ConSeguir>(
  pagina: PaginaDeTramo<Fila, Recorrido>,
  sentido: Sentido,
): boolean {
  return pagina[sentido] !== null || pagina.recorrido !== null
}

// «Seguir buscando» vuelve al mismo tramo.
function conSuTramo<Recorrido extends ConSeguir>(
  recorrido: Recorrido | null,
  tramo: Tramo,
): Recorrido | null {
  const cursor = leerCursor(recorrido?.seguir)
  return recorrido === null || cursor === null
    ? recorrido
    : { ...recorrido, seguir: codificarCursor({ ...cursor, cumple: tramo === 'cumplen' }) }
}

// El otro tramo, para lo que falta de la página; con la página llena, una sola fila dice si hay algo más allá (y no se muestra).
async function leerElOtro<Fila, Recorrido extends ConSeguir>(
  leer: LectorDeTramo<Fila, Recorrido>,
  cursor: Cursor | null,
  faltan: number,
): Promise<Resultado<{ filas: Fila[]; hayMas: boolean; recorrido: Recorrido | null }>> {
  const leida = await leer({ cursor, tamano: Math.max(faltan, 1) })
  if (!leida.ok) {
    return leida
  }
  const { filas, recorrido } = leida.data
  const sentido = cursor?.sentido ?? 'siguiente'
  return ok(
    faltan > 0
      ? // Si se quedó en su tope lo dice «Seguir buscando», no «Siguiente» ni «Anterior».
        { filas, hayMas: leida.data[sentido] !== null, recorrido }
      : { filas: [], hayMas: filas.length > 0 || recorrido !== null, recorrido: null },
  )
}

// Lo que se juntó de cada tramo y si hay más hacia el lado que se camina.
type Juntas<Fila, Recorrido> = {
  cumplen: Fila[]
  resto: Fila[]
  hayMas: boolean
  recorrido: Recorrido | null
}

const EL_OTRO: Record<Tramo, Tramo> = { cumplen: 'resto', resto: 'cumplen' }

// Por dónde empieza la página y si, al terminarse ese tramo, sigue en el otro: hacia adelante se pasa de los que cumplen al resto; hacia atrás, al revés.
function recorridoDeLosTramos(cursor: Cursor | null) {
  const primero: Tramo = cursor?.cumple === false ? 'resto' : 'cumplen'
  return cursor?.sentido === 'anterior'
    ? { primero, sigueEnElOtro: primero === 'resto', desde: DESDE_EL_FINAL }
    : { primero, sigueEnElOtro: primero === 'cumplen', desde: null }
}

async function juntar<Fila, Recorrido extends ConSeguir>(
  pedido: Pedido<Fila, Recorrido>,
): Promise<Resultado<Juntas<Fila, Recorrido>>> {
  const { cursor, tamano, leer } = pedido
  const sentido = cursor?.sentido ?? 'siguiente'
  const { primero, sigueEnElOtro, desde } = recorridoDeLosTramos(cursor)
  const leida = await leer[primero]({ cursor, tamano })
  if (!leida.ok) {
    return leida
  }
  const { filas, recorrido } = leida.data
  const juntas: Juntas<Fila, Recorrido> = {
    cumplen: [],
    resto: [],
    [primero]: filas,
    hayMas: leida.data[sentido] !== null,
    recorrido: conSuTramo(recorrido, primero),
  }
  if (!sigueEnElOtro || hayMas(leida.data, sentido)) {
    return ok(juntas)
  }
  const segundo = EL_OTRO[primero]
  const otro = await leerElOtro(leer[segundo], desde, tamano - filas.length)
  if (!otro.ok) {
    return otro
  }
  return ok({
    ...juntas,
    [segundo]: otro.data.filas,
    hayMas: otro.data.hayMas,
    recorrido: conSuTramo(otro.data.recorrido, segundo),
  })
}

// La página, con cada cursor en el grupo de su fila. Como en `armarPaginaPor()`: con cursor hacia adelante siempre hay «anterior», y hacia atrás siempre
// hay «siguiente».
export async function leerPorTramos<Fila, Recorrido extends ConSeguir>(
  pedido: Pedido<Fila, Recorrido>,
): Promise<Resultado<PaginaPorTramos<Fila, Recorrido>>> {
  const juntas = await juntar(pedido)
  if (!juntas.ok) {
    return juntas
  }
  const { cumplen, resto, recorrido } = juntas.data
  const filas = [...cumplen, ...resto]
  const hacia = (indice: number, sentido: Sentido): string | null => {
    const fila = filas[indice]
    return fila === undefined
      ? null
      : codificarCursor({
          instante: pedido.claves.instanteDe(fila),
          id: pedido.claves.idDe(fila),
          sentido,
          cumple: indice < cumplen.length,
        })
  }
  const haciaAtras = pedido.cursor?.sentido === 'anterior'
  const haySiguiente = haciaAtras || juntas.data.hayMas
  const hayAnterior = haciaAtras ? juntas.data.hayMas : pedido.cursor !== null
  return ok({
    filas,
    cumplen: cumplen.length,
    siguiente: haySiguiente ? hacia(filas.length - 1, 'siguiente') : null,
    anterior: hayAnterior ? hacia(0, 'anterior') : null,
    recorrido,
  })
}
