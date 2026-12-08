// Los enlaces por alta de un origen (docs/GLOSARIO.md › «Enlaces por alta»): cuántos enlaces, VIN o lotes trae de una vez su alta de
// vehículo. Con 1 el campo es de una línea y lo traído llena el formulario; con más, se pegan uno por línea y se revisa cada uno. La base
// guarda de 1 a 20 (`vehiculos_alta_por_origen.enlaces_por_alta`); el tope absoluto de lo que se consulta sigue siendo `MAXIMO_DE_LINEAS`.
import { MAXIMO_DE_LINEAS, lineasDe } from './apibara'

export const ENLACES_POR_ALTA_DE_FABRICA = 1
export const MAXIMO_DE_ENLACES_POR_ALTA = MAXIMO_DE_LINEAS
export const MOTIVO_DE_ENLACES_POR_ALTA = `Escribe un número de 1 a ${MAXIMO_DE_ENLACES_POR_ALTA}.`

export type LecturaDeEnlacesPorAlta = { ok: true; valor: number } | { ok: false; motivo: string }

// Lo escrito en el modal de la pestaña «Alta»: un entero de 1 a 20.
export function leerEnlacesPorAlta(texto: string): LecturaDeEnlacesPorAlta {
  const limpio = texto.trim()
  if (!/^\d+$/.test(limpio)) return { ok: false, motivo: MOTIVO_DE_ENLACES_POR_ALTA }
  const valor = Number(limpio)
  return valor >= 1 && valor <= MAXIMO_DE_ENLACES_POR_ALTA
    ? { ok: true, valor }
    : { ok: false, motivo: MOTIVO_DE_ENLACES_POR_ALTA }
}

// Lo pegado en el campo de una línea: la primera línea con algo (recortada) y si había otras distintas.
export function primerEnlace(texto: string): { texto: string; habiaMas: boolean } {
  const lineas = lineasDe(texto)
  return { texto: lineas[0] ?? '', habiaMas: lineas.length > 1 }
}

export function ayudaDelPegado(tope: number): string {
  return `Uno por línea, hasta ${tope}.`
}
