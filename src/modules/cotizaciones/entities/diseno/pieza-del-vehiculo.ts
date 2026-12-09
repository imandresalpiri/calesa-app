// Dónde va la tarjeta del vehículo en el editor de la hoja (docs/GLOSARIO.md › «Lugar del vehículo»): la pieza `{ tipo: 'vehiculo' }` de una sección principal
// y sin nivel, o, sin pieza (todo diseño de antes), suelta arriba de las secciones. Las mismas reglas que la tarjeta del total. Puras.
import type { Diseno, Posicion, SeccionDeDiseno } from '../diseno'
import { sumarItem } from './insercion-del-diseno'
import { esPrincipalSinNivel } from './total-de-la-hoja'

// La sección donde la base la acepta: principal y sin nivel de ver (`vehiculo_en_avanzado`, `vehiculo_con_nivel`).
export const admiteElVehiculo = esPrincipalSinNivel

export const MOTIVO_DEL_VEHICULO_FUERA_DE_LUGAR =
  'La tarjeta del vehículo va en una sección principal sin nivel.'
export const MOTIVO_DEL_VEHICULO_REPETIDO = 'La tarjeta del vehículo ya está en la hoja.'

// Por qué la tarjeta del vehículo no va en esa sección (nulo si va).
export const motivoParaElVehiculo = (
  s: Pick<SeccionDeDiseno, 'presentacion' | 'nivel_ver'>,
): string | null => (admiteElVehiculo(s) ? null : MOTIVO_DEL_VEHICULO_FUERA_DE_LUGAR)

// La primera pieza del vehículo, con su sección, su lugar en la lista y su posición; nula sin pieza (la hoja la dibuja suelta arriba).
export function dondeVaElVehiculo(
  d: Diseno,
): { seccion: string; indice: number; posicion: Posicion } | null {
  for (const s of d.secciones) {
    const indice = s.items.findIndex((it) => it.tipo === 'vehiculo')
    const item = s.items[indice]
    if (item !== undefined) return { seccion: s.id, indice, posicion: item.posicion }
  }
  return null
}

// «Ubicar en la hoja» y «Agregar» de un diseño sin la pieza: en el primer lugar libre de la primera sección que la admite (a todo el ancho). Sin ninguna, con
// la hoja en el tope o si ya está, el diseño tal cual.
export function ubicarElVehiculo(d: Diseno): Diseno {
  if (dondeVaElVehiculo(d) !== null) return d
  const s = d.secciones.find(admiteElVehiculo)
  return s === undefined ? d : sumarItem(d, s.id, { tipo: 'vehiculo' })
}
