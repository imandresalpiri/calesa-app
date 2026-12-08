// El renglón de un destino en «Qué falta» (`docs/GLOSARIO.md` › «Renglón de destino»): qué dice y cuál es su único botón. Recibe la vista previa ya resumida (una regla de `entities` no
// importa otro módulo): cómo se llama cada obligatorio que falta y si otra cosa cierra el paso (la salida o el rol). Puro.

export type VistaResumida = {
  // Los nombres de los obligatorios sin cumplir.
  faltan: readonly string[]
  // Algo que no es un requisito ni la nota cierra el paso.
  impedido: boolean
}

export type RenglonDeDestino =
  // Se puede mover: «Pasar a <destino>».
  | { tipo: 'listo'; texto: string; boton: 'mover' }
  // Cumple todo, pero quien mira no puede mover: sin el botón de pasar.
  | { tipo: 'sin_permiso' | 'impedido'; texto: string; boton: 'ver' }
  | { tipo: 'faltan'; texto: string; boton: 'ver'; cuantos: number }
  // La vista previa de este destino no se pudo leer.
  | { tipo: 'sin_vista'; texto: string; boton: 'reintentar' }

// Cuántos nombres de lo que falta se dicen antes de «+N».
const NOMBRES_QUE_SE_DICEN = 2

function textoDeLoQueFalta(faltan: readonly string[]): string {
  const cuantas = faltan.length === 1 ? 'Falta 1' : `Faltan ${String(faltan.length)}`
  const resto = faltan.length - NOMBRES_QUE_SE_DICEN
  const nombres = faltan.slice(0, NOMBRES_QUE_SE_DICEN).join(', ')
  return `${cuantas}: ${nombres}${resto > 0 ? ` +${String(resto)}` : ''}`
}

export function renglonDeDestino({
  vista,
  puedeMover,
}: {
  vista: VistaResumida | null
  puedeMover: boolean
}): RenglonDeDestino {
  if (vista === null) return { tipo: 'sin_vista', texto: 'No se pudo revisar', boton: 'reintentar' }
  const cuantos = vista.faltan.length
  if (cuantos > 0) {
    return { tipo: 'faltan', texto: textoDeLoQueFalta(vista.faltan), boton: 'ver', cuantos }
  }
  if (vista.impedido) return { tipo: 'impedido', texto: 'No se puede mover', boton: 'ver' }
  if (!puedeMover) return { tipo: 'sin_permiso', texto: 'No falta nada', boton: 'ver' }
  return { tipo: 'listo', texto: 'Listo', boton: 'mover' }
}

/** El botón que pasa a un destino: dice el paso. A la final, «Marcar como <fase>». */
export function textoDePasar(destino: string, esFinal: boolean): string {
  return esFinal ? `Marcar como ${destino}` : `Pasar a ${destino}`
}

/** La línea que explica un destino: la descripción de la fase o, sin ella, el paso. */
export function explicacionDelDestino(destino: string, descripcion: string | null): string {
  return descripcion ?? `Pasa a «${destino}».`
}

/** «Mover a «Aduana»»: el botón del pie de «Qué falta para…» y el título del modal de mover (sin fase, «a la fase inicial»). */
export function textoDeMoverA(destino: string, sinFase = false): string {
  return sinFase ? `Mover a la fase inicial «${destino}»` : `Mover a «${destino}»`
}

/** El botón «Ver qué falta» de un renglón: con lo que falta, cuánto. */
export function botonDeVerQueFalta(cuantos: number): string {
  return cuantos > 0 ? `Ver qué falta (${String(cuantos)})` : 'Ver qué falta'
}

/** Su nombre accesible: lo que se ve y para qué destino. */
export function nombreDeVerQueFalta(destino: string, cuantos: number): string {
  return `${botonDeVerQueFalta(cuantos)} para «${destino}»`
}

/** El título del modal con los requisitos de un destino. */
export function tituloDeQueFalta(destino: string): string {
  return `Qué falta para «${destino}»`
}

/** El título del modal de una fase de la cadena por la que la unidad ya pasó. */
export function tituloDeLaFasePasada(fase: string): string {
  return `Su paso por «${fase}»`
}

export const TITULO_SIN_DESTINO = 'Qué falta'
export const DESTINO_QUE_YA_NO_ESTA =
  'Ese destino ya no está disponible: la unidad cambió de fase o esa salida ya no existe.'

/** En el modal de mover, lo opcional que queda sin cumplir en un destino listo. */
export function textoDeLosOpcionales(sinCumplir: number): string {
  return sinCumplir === 1
    ? 'Queda 1 opcional sin cumplir.'
    : `Quedan ${String(sinCumplir)} opcionales sin cumplir.`
}
