// Cómo se llama cada pieza del acomodo en el editor (el botón «Elegir «Correo»», los anuncios, el inspector): una tarjeta por su título (el escrito o
// el automático), un control fijo por su nombre de siempre y un campo por su etiqueta. Nada de React.
import type { AcomodoDelAlta } from './acomodo-del-alta'
import { CONTROL_DEL_ALTA } from './acomodo-del-alta'
import { tituloDe } from './aplicar-el-acomodo'
import type { CampoDeLead } from './campo'
import type { NombresDelAcomodo } from './edicion-del-acomodo'

export const NOMBRE_DEL_CONTROL: Readonly<Record<string, string>> = {
  [CONTROL_DEL_ALTA.telefono]: 'Teléfono principal',
  [CONTROL_DEL_ALTA.nombre]: 'Nombre',
  [CONTROL_DEL_ALTA.extras]: 'Teléfonos extra',
  [CONTROL_DEL_ALTA.tipo]: 'Tipo',
  [CONTROL_DEL_ALTA.origen]: 'Origen del lead',
}

// Sin comillas: lo que va en un `<option>` o un título.
export const nombreDelControl = (clave: string, layout: readonly CampoDeLead[]): string =>
  NOMBRE_DEL_CONTROL[clave] ?? layout.find((c) => c.clave === clave)?.etiqueta ?? clave

export function nombresDelAcomodo(
  acomodo: AcomodoDelAlta,
  layout: readonly CampoDeLead[],
): NombresDelAcomodo {
  const titulos = new Map(acomodo.tarjetas.map((t) => [t.id, tituloDe(t, layout)]))
  return {
    tarjeta: (id) => `«${titulos.get(id) ?? id}»`,
    campo: (clave) => `«${nombreDelControl(clave, layout)}»`,
  }
}
