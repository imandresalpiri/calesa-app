import type { FilaDeItem } from '../nucleo/item'

// El orden de los repuestos de un proyecto (`?orden=`): «Por paso» (el de siempre: por el orden de los estados del flujo, y dentro de cada uno el de la hoja) o «Más tiempo sin moverse»
// (el que lleva más tiempo en su estado primero). Se aplica en el navegador sobre lo que la hoja ya leyó (≤ 200 filas). Puro.

export const ORDENES_DE_ITEMS = ['por_paso', 'sin_moverse'] as const
export type OrdenDeItems = (typeof ORDENES_DE_ITEMS)[number]

export const ORDEN_POR_DEFECTO: OrdenDeItems = 'por_paso'
export const CLAVE_DEL_ORDEN = 'orden'

export const TEXTO_DEL_ORDEN: Record<OrdenDeItems, string> = {
  por_paso: 'Por paso',
  sin_moverse: 'Más tiempo sin moverse',
}

/** Lo que dice la URL; lo que no es un orden de la lista es el de siempre. */
export function leerOrdenDeItems(valor: string | null | undefined): OrdenDeItems {
  return ORDENES_DE_ITEMS.find((orden) => orden === valor) ?? ORDEN_POR_DEFECTO
}

type Fila = Pick<FilaDeItem, 'fase' | 'faseDesde'>

// Un `Array.sort` es estable: lo que empata queda en el orden de la hoja.
function porPaso(a: Fila, b: Fila, lugar: ReadonlyMap<string, number> | null): number {
  const rango = (fila: Fila) => (fila.fase === null ? 2 : lugar?.has(fila.fase.id) ? 0 : 1)
  const porRango = rango(a) - rango(b)
  if (porRango !== 0 || a.fase === null || b.fase === null) return porRango
  return (lugar?.get(a.fase.id) ?? 0) - (lugar?.get(b.fase.id) ?? 0)
}

// `fase_desde` es un instante ISO: el más viejo primero; un ítem sin fase (sin fecha) después.
function sinMoverse(a: Fila, b: Fila): number {
  if (a.faseDesde === null || b.faseDesde === null) {
    return Number(a.faseDesde === null) - Number(b.faseDesde === null)
  }
  return Date.parse(a.faseDesde) - Date.parse(b.faseDesde)
}

/** Las mismas filas en el orden elegido (una copia: la hoja no se toca). */
export function ordenarItems<T extends Fila>(
  filas: readonly T[],
  orden: OrdenDeItems,
  lugarDeLasFases: ReadonlyMap<string, number> | null,
): T[] {
  return [...filas].sort((a, b) =>
    orden === 'sin_moverse' ? sinMoverse(a, b) : porPaso(a, b, lugarDeLasFases),
  )
}
