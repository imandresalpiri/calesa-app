// «Sin lugar en la hoja (N)» del editor de la hoja: las filas de la fórmula que la hoja tiene que dibujar y todavía no tienen pieza (las que la base rechazaría
// con `nodo_sin_seccion`: todo input y constante que no es auxiliar, la variante y la bandera que condiciona o pide algo; `validar-diseno-cobertura.ts`). Cada
// una con la pieza que la dibuja: la variante en sus chips, la bandera en su interruptor y lo demás en una celda. Puras; en el orden de la fórmula. Antes que
// ellas, la tarjeta del vehículo si todavía no está en una sección: no frena publicar (sin lugar va suelta arriba de las secciones), pero se ubica desde aquí.
import type { Diseno } from '../diseno'
import type { Definicion } from '../formula'
import { esta } from '../medidor'
import type { Nodo } from '../nodos'
import { indexar } from '../validar-diseno-contexto'
import { dondeVaElVehiculo } from './pieza-del-vehiculo'

export type FilaSinLugar = {
  nodo: string
  etiqueta: string
  tipo: 'celda' | 'variante' | 'interruptor'
}

const SIN_CONTEXTO = { niveles: [], retirados: [], tonos: [] }

// Lo que la hoja ya dibuja: el nodo de cada celda, subtotal, variante e interruptor, y el porcentaje que muestra una celda con secundario. Los atajos no
// dibujan su valor (van sobre su celda) y la tarjeta del total repite el suyo.
export function nodosDibujados(def: Definicion, d: Diseno): Set<string> {
  const nodos = new Map(def.nodos.map((n) => [n.id, n]))
  const dibujados = new Set<string>()
  for (const s of d.secciones) {
    for (const it of s.items) {
      if (it.tipo === 'total' || it.tipo === 'vehiculo' || it.tipo === 'atajos') continue
      dibujados.add(it.nodo)
      const n = it.tipo === 'celda' && it.secundario !== undefined ? nodos.get(it.nodo) : undefined
      if (n?.tipo === 'calculo' && n.op === 'porcentaje_de') dibujados.add(n.pct)
    }
  }
  return dibujados
}

// La tarjeta del vehículo no está en ninguna sección (todo diseño de antes): la hoja la dibuja suelta arriba.
export const vehiculoSinLugar = (d: Diseno): boolean => dondeVaElVehiculo(d) === null

// El número de «Sin lugar en la hoja (N)»: las filas y la tarjeta del vehículo.
export const cuantosSinLugar = (filas: readonly FilaSinLugar[], vehiculo: boolean): number =>
  filas.length + (vehiculo ? 1 : 0)

export const piezaQueLoDibuja = (n: Nodo): FilaSinLugar['tipo'] => {
  if (n.tipo === 'opcion') return 'variante'
  return n.tipo === 'bandera' ? 'interruptor' : 'celda'
}

export function filasSinLugar(def: Definicion, d: Diseno): FilaSinLugar[] {
  const ix = indexar(def, SIN_CONTEXTO, { visitas: 0 })
  const dibujados = nodosDibujados(def, d)
  return def.nodos.flatMap((n) => {
    const pide =
      n.tipo === 'input' ||
      (n.tipo === 'constante' && !esta(ix.auxiliares, n.id, ix.m)) ||
      n.tipo === 'opcion' ||
      (n.tipo === 'bandera' &&
        (esta(ix.condicionadas, n.id, ix.m) || esta(ix.requeridas, n.id, ix.m)))
    return pide && !dibujados.has(n.id)
      ? [{ nodo: n.id, etiqueta: n.etiqueta, tipo: piezaQueLoDibuja(n) }]
      : []
  })
}
