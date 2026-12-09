// El renglón «Paso» de un ítem de repuesto (`docs/GLOSARIO.md` › «Estado del ítem»): de los destinos de «Qué falta», cuál es el que sigue, qué se dice de él y cuál es su único botón. Puro: parte
// del mismo renglón de destino que un vehículo (`renglon-de-destino.ts`).
import type { RenglonDeDestino } from './renglon-de-destino'

export const ULTIMO_PASO = 'Último paso'
export const PASO_CON_PROYECTO_CERRADO = 'Proyecto cerrado: el ítem no se mueve.'
export const PIDE_QUE_LO_MUEVAN = 'Pídelo a quien sí puede.'

/** El destino que sigue: la salida hacia adelante más cercana o, si ninguna va hacia adelante (y sin fase), la primera. Los destinos llegan en el orden de las fases. */
export function destinoQueSigue<D extends { orden: number }>(
  destinos: readonly D[],
  ordenDeLaFase: number | null,
): D | null {
  const adelante =
    ordenDeLaFase === null ? undefined : destinos.find((d) => d.orden > ordenDeLaFase)
  return adelante ?? destinos[0] ?? null
}

/** Lo que dice el paso cuando no hay nada que ofrecer, sin leer los destinos; nulo si puede seguir. */
export function pasoSinAcciones({
  cerrado,
  esFinal,
}: {
  cerrado: boolean
  esFinal: boolean
}): string | null {
  if (cerrado) return PASO_CON_PROYECTO_CERRADO
  return esFinal ? ULTIMO_PASO : null
}

// En el paso sólo va cuánto falta (los nombres, en el modal); lo demás, lo que dice el renglón del destino.
function detalleDe(renglon: RenglonDeDestino): string {
  if (renglon.tipo !== 'faltan') {
    return renglon.texto.charAt(0).toLowerCase() + renglon.texto.slice(1)
  }
  return renglon.cuantos === 1 ? 'falta 1' : `faltan ${String(renglon.cuantos)}`
}

/** «Listo:» (delante de su botón) o «Sigue: En tránsito · falta 1». */
export function textoDeLoQueSigue(destino: string, renglon: RenglonDeDestino): string {
  return renglon.tipo === 'listo' ? 'Listo:' : `Sigue: ${destino} · ${detalleDe(renglon)}`
}

export type BotonDelPaso = 'pasar' | 'ver' | 'reintentar'

/** El botón del renglón. Sin nada que falte y sin permiso para mover, ninguno. */
export function botonDelPaso(renglon: RenglonDeDestino): BotonDelPaso | null {
  if (renglon.tipo === 'sin_permiso') return null
  return renglon.boton === 'mover' ? 'pasar' : renglon.boton
}

export function flujoSinConfigurar(sinVehiculo: boolean): string {
  return sinVehiculo
    ? 'El flujo de los proyectos sin vehículo no está configurado.'
    : 'El flujo de este origen no está configurado.'
}
