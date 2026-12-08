// «Lo que sigue» de «Qué falta»: la fase actual, la siguiente y las que vienen por el camino principal (los nodos de la cadena de la unidad), hasta un tope. Puro.
import type { NodoDeLaCadena } from './cadena'

// Cuántos pasos entran en una línea de la columna.
export const TOPE_DEL_CAMINO_QUE_SIGUE = 4

export type PasoDelCamino = {
  clave: string
  nombre: string
  color: string | null
  momento: 'actual' | 'siguiente' | 'despues'
}

export type CaminoQueSigue = { pasos: PasoDelCamino[]; sigue: boolean }

/** Nulo sin fase (las iniciales no son una secuencia) o sin nada por delante. `sigue`: hay más fases que las que se dibujan. */
export function caminoQueSigue(nodos: readonly NodoDeLaCadena[]): CaminoQueSigue | null {
  const actual = nodos.find((n) => n.tipo === 'actual')
  const faltan = nodos.filter((n) => n.tipo === 'falta')
  if (!actual?.faseId || faltan.length === 0) return null
  const todos = [actual, ...faltan]
  return {
    pasos: todos.slice(0, TOPE_DEL_CAMINO_QUE_SIGUE).map((n, i) => ({
      clave: n.clave,
      nombre: n.nombre,
      color: n.color,
      momento: i === 0 ? 'actual' : i === 1 ? 'siguiente' : 'despues',
    })),
    sigue: todos.length > TOPE_DEL_CAMINO_QUE_SIGUE,
  }
}
