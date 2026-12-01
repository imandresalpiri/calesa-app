// Cómo se llama cada pieza del acomodo de «Nuevo lead» en el editor (el botón «Elegir «Correo»», los anuncios, el inspector): una tarjeta por su
// título (el escrito o el automático), un control fijo por su nombre de siempre y un campo por su etiqueta. Nada de React.
import type { NombresDelAcomodo } from '@/shared/lib/acomodo/edicion'
import {
  nombreDelControl as nombreDelControlCon,
  nombresDelAcomodo as nombresDelAcomodoCon,
} from '@/shared/lib/acomodo/modelo'
import type { AcomodoDelAlta } from './acomodo-del-alta'
import type { CampoDeLead } from './campo'
import { modeloDelAltaDeLeads } from './modelo-del-acomodo'

export { NOMBRE_DEL_CONTROL } from './modelo-del-acomodo'

// Sin comillas: lo que va en un `<option>` o un título.
export const nombreDelControl = (clave: string, layout: readonly CampoDeLead[]): string =>
  nombreDelControlCon(clave, modeloDelAltaDeLeads(layout))

export const nombresDelAcomodo = (
  acomodo: AcomodoDelAlta,
  layout: readonly CampoDeLead[],
): NombresDelAcomodo => nombresDelAcomodoCon(acomodo, modeloDelAltaDeLeads(layout))
