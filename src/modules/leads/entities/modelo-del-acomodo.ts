// El modelo del acomodo de «Nuevo lead» (`ModeloDelAcomodo` de `@/shared/lib/acomodo/modelo`): los campos del layout, los controles fijos
// (teléfono, nombre, extras, tipo, origen), los obligatorios, el acomodo de fábrica, los títulos y las notas automáticas. Nada de React.
import type {
  ControlColocado as ControlDelModelo,
  ModeloDelAcomodo,
  TarjetaColocada as TarjetaDelModelo,
} from '@/shared/lib/acomodo/modelo'
import { acomodoDeFabrica, tituloAutomatico } from './acomodo-de-fabrica'
import {
  CONTROL_DEL_ALTA,
  CONTROLES_FIJOS_DEL_ALTA,
  OBLIGATORIOS_DE_LEADS,
} from './acomodo-del-alta'
import type { CampoDeLead } from './campo'

export const NOTA_DE_CONTACTO = 'Nombre y teléfono son obligatorios.'
export const NOTA_DEL_TELEFONO = 'El teléfono es obligatorio.'
export const NOTA_DEL_NOMBRE = 'El nombre es obligatorio.'
export const NOTA_DE_OPCIONALES = 'Opcionales.'

// Un control en su tarjeta: un campo configurable (`campo`) o uno fijo (`campo` nulo: teléfono, nombre, extras, tipo, origen).
export type ControlColocado = ControlDelModelo<CampoDeLead>
export type TarjetaColocada = TarjetaDelModelo<CampoDeLead>

export const NOMBRE_DEL_CONTROL: Readonly<Record<string, string>> = {
  [CONTROL_DEL_ALTA.telefono]: 'Teléfono principal',
  [CONTROL_DEL_ALTA.nombre]: 'Nombre',
  [CONTROL_DEL_ALTA.extras]: 'Teléfonos extra',
  [CONTROL_DEL_ALTA.tipo]: 'Tipo',
  [CONTROL_DEL_ALTA.origen]: 'Origen del lead',
}

// La nota automática, por lo que lleva: los obligatorios de Contacto; nada con un requerido, con tipo u origen, o sin campos; si no, «Opcionales.».
export function notaAutomatica(controles: readonly ControlColocado[]): string | null {
  const tiene = (clave: string) => controles.some((c) => c.clave === clave)
  const telefono = tiene(CONTROL_DEL_ALTA.telefono)
  const nombre = tiene(CONTROL_DEL_ALTA.nombre)
  if (telefono && nombre) return NOTA_DE_CONTACTO
  if (telefono) return NOTA_DEL_TELEFONO
  if (nombre) return NOTA_DEL_NOMBRE
  if (tiene(CONTROL_DEL_ALTA.tipo) || tiene(CONTROL_DEL_ALTA.origen)) return null
  const campos = controles.flatMap((c) => (c.campo ? [c.campo] : []))
  return campos.length === 0 || campos.some((c) => c.requerido) ? null : NOTA_DE_OPCIONALES
}

export function modeloDelAltaDeLeads(
  layout: readonly CampoDeLead[],
): ModeloDelAcomodo<CampoDeLead> {
  return {
    campos: layout,
    fijos: CONTROLES_FIJOS_DEL_ALTA,
    obligatorios: OBLIGATORIOS_DE_LEADS,
    fabrica: acomodoDeFabrica(layout),
    tituloAutomatico: (id) => tituloAutomatico(id, layout),
    notaAutomatica,
    nombreDelFijo: (clave) => NOMBRE_DEL_CONTROL[clave],
  }
}
