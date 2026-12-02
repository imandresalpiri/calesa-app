// Cómo dibuja la hoja cada rejilla con posiciones (docs/GLOSARIO.md › «Posición (en la rejilla)», docs/DECISIONES.md › «La hoja en una rejilla libre»):
// desde el corte de su pieza más exigente cada pieza va en su lugar, y la rejilla declara sus filas (`auto` la ocupada, `ALTO_DE_UNA_FILA_VACIA` la que
// no). Se calcula con las piezas que llegaron de la base, después del nivel (lo que esconde deja su lugar vacío) y antes de las condiciones (lo que una
// condición apaga queda `auto` y colapsa). Si a alguna pieza le falta la posición (una hoja de prueba), nulo: el flujo de siempre. Puro, sin Zod.
import {
  enOrdenDeLosGrupos,
  gruposDeLasFilas,
  type GruposDeFilas,
  type PiezaAlineada,
} from '@/shared/lib/rejilla/grupos'
import {
  alineacionDeLaPieza,
  alineacionDeLaSeccion,
  repartoDeLaSeccion,
  type AspectoDeItem,
  type AspectoDeSeccion,
  type RepartoDeLaSeccion,
} from './aspecto-de-la-hoja'
import type { ItemDeHoja, SeccionDeHoja } from './hoja'
import {
  COLUMNAS_DE_LA_REJILLA,
  columnasDeLaCelda,
  corteDe,
  corteDeLaRejilla,
  enOrdenDeLectura,
  pistasDeLasFilas,
  SECCION_AUTOMATICA,
  ultimaFila,
  type Corte,
  type PiezaEnLaRejilla,
} from './rejilla-de-la-hoja'

// Una rejilla que dibuja posiciones: desde qué corte y sus pistas de filas (el texto de `grid-template-rows`).
export type RejillaDibujada = { corte: Corte | 'siempre'; filas: string }
// La de las celdas de una sección: con piezas arriba y abajo, sus dos grupos de filas (`filas` ya los trae); nulo, todas del mismo lado.
export type RejillaDeLasCeldas = RejillaDibujada & { grupos: GruposDeFilas | null }
// La de las secciones, con la fila del bloque del avanzado (docs/GLOSARIO.md › «Bloque del avanzado»).
export type RejillaDeLasSecciones = RejillaDibujada & { filaDelBloque: number }

// Las columnas de un ítem: la celda, con nombre o en número; los demás, toda la fila si no dicen.
export const columnasDelItem = (item: ItemDeHoja): number =>
  item.tipo === 'celda' ? columnasDeLaCelda(item.ancho) : (item.ancho ?? COLUMNAS_DE_LA_REJILLA)

const piezaDelItem = (item: ItemDeHoja): PiezaEnLaRejilla | null =>
  item.posicion === undefined
    ? null
    : { posicion: item.posicion, ancho: columnasDelItem(item), alto: item.alto ?? 1 }

// Lo que la rejilla de las secciones lee de cada una (la de la hoja y la del lienzo del editor).
type LugarDeLaSeccion = Pick<SeccionDeHoja, 'presentacion' | 'posicion' | 'ancho' | 'alto'>

// Una sección sin ancho es «Automática»: mide 6 columnas y las toma desde `5xl`.
const piezaDeLaSeccion = (s: LugarDeLaSeccion): PiezaEnLaRejilla | null =>
  s.posicion === undefined
    ? null
    : { posicion: s.posicion, ancho: s.ancho ?? SECCION_AUTOMATICA.columnas, alto: s.alto ?? 1 }

const corteDeLaSeccion = (s: LugarDeLaSeccion) =>
  s.ancho === undefined ? SECCION_AUTOMATICA.corte : corteDe(s.ancho)

// Las piezas de una lista, o nulo si está vacía o a alguna le falta la posición.
function piezasDe<T, P extends PiezaEnLaRejilla>(
  lista: readonly T[],
  pieza: (x: T) => P | null,
): P[] | null {
  const salida: P[] = []
  for (const x of lista) {
    const p = pieza(x)
    if (p === null) return null
    salida.push(p)
  }
  return salida.length === 0 ? null : salida
}

// Una celda o un subtotal que en una hoja en par va en dos (glosario: «Variante en par»).
const vaEnDos = (item: ItemDeHoja): boolean =>
  (item.tipo === 'celda' || item.tipo === 'subtotal') && item.enPar === true

type LadoDeLaSeccion = Pick<SeccionDeHoja, 'presentacion'> & Pick<AspectoDeSeccion, 'alineacion'>
type LugarDeLaPieza = Pick<AspectoDeItem, 'posicion' | 'alineacion'>

// La rejilla de las celdas de una sección, con todos sus ítems (también los que una condición apaga). En una hoja en par, una sección con un ítem que va en dos
// dibuja en orden de lectura: los dos hermanos no caben en el lugar de uno.
export function rejillaDeLosItems(
  seccion: LadoDeLaSeccion & Pick<SeccionDeHoja, 'items'>,
  { enPar = false }: { enPar?: boolean } = {},
): RejillaDeLasCeldas | null {
  if (enPar && seccion.items.some(vaEnDos)) return null
  const piezas = piezasDe(seccion.items, (item) => {
    const pieza = piezaDelItem(item)
    return pieza === null ? null : { ...pieza, alineacion: alineacionDeLaPieza(item, seccion) }
  })
  return piezas === null ? null : rejillaDeLasPiezas(piezas)
}

// La rejilla de unas piezas ya medidas, cada una con su lado; `extra` suma sus filas sin pesar en el corte (el «+» del lienzo del editor, en su fila). Nula
// sin piezas.
export function rejillaDeLasPiezas(
  piezas: readonly PiezaAlineada[],
  extra: readonly PiezaEnLaRejilla[] = [],
): RejillaDeLasCeldas | null {
  if (piezas.length === 0) return null
  const grupos = gruposDeLasFilas(piezas, extra)
  return {
    corte: corteDeLaRejilla(piezas.map((p) => corteDe(p.ancho))),
    filas: grupos?.filas ?? pistasDeLasFilas([...piezas, ...extra]),
    grupos,
  }
}

// Cómo reparte sus piezas la sección que se dibuja: sin sus dos grupos (el flujo: una hoja en par o de prueba) no puede separarlas, y van todas del lado de
// la sección.
export function repartoDibujado(
  seccion: LadoDeLaSeccion,
  items: readonly LugarDeLaPieza[],
  grupos: GruposDeFilas | null,
): RepartoDeLaSeccion {
  const reparto = repartoDeLaSeccion(seccion, items)
  return reparto === 'dos_grupos' && grupos === null ? alineacionDeLaSeccion(seccion) : reparto
}

// Las piezas de una sección en el orden en que se leen (el del DOM y del Tab, en todo ancho): con dos grupos, primero las de arriba y después las de abajo.
export function piezasEnSuOrden<T>(
  piezas: readonly T[],
  seccion: LadoDeLaSeccion,
  grupos: GruposDeFilas | null,
  itemDe: (pieza: T) => LugarDeLaPieza,
): T[] {
  const posicionDe = (pieza: T) => itemDe(pieza).posicion
  return grupos === null
    ? enOrdenDeLectura(piezas, posicionDe)
    : enOrdenDeLosGrupos(piezas, posicionDe, (pieza) => alineacionDeLaPieza(itemDe(pieza), seccion))
}

// La fila donde se dibuja una pieza con dos grupos; sin ellos, nada: la de su posición.
export const filaDibujada = (
  item: LugarDeLaPieza,
  seccion: LadoDeLaSeccion,
  grupos: GruposDeFilas | null,
): number | undefined =>
  grupos === null || item.posicion === undefined
    ? undefined
    : grupos.filaDibujada(item.posicion.fila, alineacionDeLaPieza(item, seccion))

// La rejilla de las secciones principales y el bloque del avanzado: el bloque va en su fila (`avanzado.fila`) o, sin ella, debajo de la última, y ocupa
// la fila entera sólo si se dibuja (`hayBloque`: avanzadas, el total suelto o el cierre). Sin principales, nulo: el bloque solo, en el flujo.
export function rejillaDeLasSecciones(
  todas: readonly LugarDeLaSeccion[],
  { avanzado, hayBloque }: { avanzado?: { fila: number }; hayBloque: boolean },
): RejillaDeLasSecciones | null {
  const principales = todas.filter((s) => s.presentacion !== 'avanzado')
  const piezas = piezasDe(principales, piezaDeLaSeccion)
  if (piezas === null) return null
  const filaDelBloque = avanzado?.fila ?? ultimaFila(piezas) + 1
  const bloque = hayBloque
    ? [{ posicion: { columna: 1, fila: filaDelBloque }, ancho: COLUMNAS_DE_LA_REJILLA, alto: 1 }]
    : []
  return {
    corte: corteDeLaRejilla(principales.map(corteDeLaSeccion)),
    filas: pistasDeLasFilas([...piezas, ...bloque]),
    filaDelBloque,
  }
}
