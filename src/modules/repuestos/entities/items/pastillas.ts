import { conteoCorto } from '@/shared/lib/conteo'
import type { FaseDelItem, FilaDeItem } from '../nucleo/item'

// Las pastillas de estado de los repuestos de un proyecto (glosario: «Pastilla de estado»): una por cada estado (fase) que algún repuesto tiene, con cuántos, y «Todos». Filtran la lista
// con el filtro `?fase=` de siempre. Se arman en el navegador sobre lo que la hoja ya leyó (≤ 200 filas), O(n). Puro.

export const CLAVE_SIN_FASE = 'sin_fase'
export const TEXTO_SIN_ESTADO = 'Sin estado'

export type PastillaDeEstado = {
  // El id de la fase o `CLAVE_SIN_FASE`.
  clave: string
  nombre: string
  // El color de la fase (el de la base); nulo en «Sin estado».
  color: string | null
  n: number
  // «4», o «37+» si la hoja no trae todo: ningún conteo es un total exacto.
  cuenta: string
}

const porNombre = new Intl.Collator('es')

/**
 * Los estados que los repuestos tienen, en el orden del flujo (`ordenDeLasFases`: el lugar de cada fase, también las jubiladas); una fase que no está en ese orden va después, por
 * nombre; «Sin estado» al final. Un estado sin repuestos no sale. Con la hoja topada (`hayMas`), cada cuenta lleva «+».
 */
export function pastillasDeEstado(
  filas: readonly Pick<FilaDeItem, 'fase'>[],
  ordenDeLasFases: ReadonlyMap<string, number> | null,
  hayMas: boolean,
): PastillaDeEstado[] {
  const fases = new Map<string, { fase: FaseDelItem; n: number }>()
  let sinEstado = 0
  for (const { fase } of filas) {
    if (fase === null) sinEstado += 1
    else fases.set(fase.id, { fase, n: (fases.get(fase.id)?.n ?? 0) + 1 })
  }
  const lugar = (id: string) => ordenDeLasFases?.get(id) ?? Number.POSITIVE_INFINITY
  const pastillas: PastillaDeEstado[] = [...fases.values()]
    .sort((a, b) => {
      const porLugar = lugar(a.fase.id) - lugar(b.fase.id)
      if (porLugar !== 0 && !Number.isNaN(porLugar)) return porLugar
      return porNombre.compare(a.fase.nombre, b.fase.nombre)
    })
    .map(({ fase, n }) => ({
      clave: fase.id,
      nombre: fase.nombre,
      color: fase.color,
      n,
      cuenta: conteoCorto({ n, hayMas }),
    }))
  if (sinEstado > 0) {
    pastillas.push({
      clave: CLAVE_SIN_FASE,
      nombre: TEXTO_SIN_ESTADO,
      color: null,
      n: sinEstado,
      cuenta: conteoCorto({ n: sinEstado, hayMas }),
    })
  }
  return pastillas
}
