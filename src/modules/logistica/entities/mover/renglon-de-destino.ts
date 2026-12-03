// El renglón de un destino en «Qué falta» (`docs/GLOSARIO.md` › «Renglón de destino»): qué dice y cuál es su único botón. Recibe la vista previa ya resumida (una regla de `entities` no
// importa otro módulo): cuántos obligatorios faltan y si otra cosa cierra el paso (la salida o el rol). Puro.

export type VistaResumida = {
  // Los obligatorios sin cumplir.
  faltan: number
  // Algo que no es un requisito ni la nota cierra el paso.
  impedido: boolean
}

export type RenglonDeDestino =
  // Se puede mover: «Mover».
  | { tipo: 'listo'; texto: string; boton: 'mover' }
  // Cumple todo, pero quien mira no puede mover: sin «Mover».
  | { tipo: 'sin_permiso'; texto: string; boton: 'ver' }
  | { tipo: 'faltan' | 'impedido'; texto: string; boton: 'ver' }
  // La vista previa de este destino no se pudo leer.
  | { tipo: 'sin_vista'; texto: string; boton: 'reintentar' }

export function renglonDeDestino({
  vista,
  puedeMover,
}: {
  vista: VistaResumida | null
  puedeMover: boolean
}): RenglonDeDestino {
  if (vista === null) return { tipo: 'sin_vista', texto: 'No se pudo revisar', boton: 'reintentar' }
  if (vista.faltan > 0) {
    const texto = vista.faltan === 1 ? 'Falta 1' : `Faltan ${String(vista.faltan)}`
    return { tipo: 'faltan', texto, boton: 'ver' }
  }
  if (vista.impedido) return { tipo: 'impedido', texto: 'No se puede mover', boton: 'ver' }
  if (!puedeMover) return { tipo: 'sin_permiso', texto: 'No falta nada', boton: 'ver' }
  return { tipo: 'listo', texto: 'Listo para mover', boton: 'mover' }
}

/** «Mover a «Aduana»»: el botón del renglón, el del pie de «Qué falta para…» y el título del modal de mover (sin fase, «a la fase inicial»). */
export function textoDeMoverA(destino: string, sinFase = false): string {
  return sinFase ? `Mover a la fase inicial «${destino}»` : `Mover a «${destino}»`
}

/** El nombre del botón «Ver qué falta» de un renglón. */
export function textoDeVerQueFalta(destino: string): string {
  return `Ver qué falta para «${destino}»`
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
