// El acomodo de «Nuevo lead» (docs/GLOSARIO.md › «Acomodo del alta»): la forma es la de todo acomodo (`@/shared/lib/acomodo/forma`, que se
// reexporta aquí) y lo guarda `ajustes_leads.alta_acomodo` (nulo: el de fábrica, que se calcula del layout). Aquí, lo propio de «Nuevo lead»: sus
// controles fijos, sus obligatorios y los ids de sus tarjetas de fábrica. La base valida con `_alta_acomodo_motivo()` (los obligatorios de leads
// sobre `_acomodo_del_alta_motivo()`). Nada de React.
import type { ObligatoriosDelAcomodo } from '@/shared/lib/acomodo/validar'

export * from '@/shared/lib/acomodo/forma'

// Los controles que no son campos configurables: tienen su clave reservada (`CLAVES_RESERVADAS_DE_LEAD`) y se mueven como un campo.
export const CONTROL_DEL_ALTA = {
  telefono: 'telefono_principal',
  nombre: 'nombre',
  extras: 'telefonos_extra',
  tipo: 'tipo',
  origen: 'origen',
} as const
export const CONTROLES_FIJOS_DEL_ALTA: readonly string[] = Object.values(CONTROL_DEL_ALTA)
// Se mueven, nunca se quitan: la base exige que estén (`_alta_acomodo_motivo()` repite la lista y el motivo).
export const OBLIGATORIOS_DEL_ACOMODO: readonly string[] = [
  CONTROL_DEL_ALTA.telefono,
  CONTROL_DEL_ALTA.nombre,
]

export const esControlFijo = (clave: string): boolean => CONTROLES_FIJOS_DEL_ALTA.includes(clave)

export const OBLIGATORIOS_DE_LEADS: ObligatoriosDelAcomodo = {
  claves: OBLIGATORIOS_DEL_ACOMODO,
  motivo: 'Nombre y teléfono tienen que estar en el formulario.',
}

// Los ids de las tarjetas de fábrica; una de un grupo es `grupo-<id del grupo>` y una agregada en el editor, `t-<n>`.
export const TARJETA_DEL_ALTA = {
  contacto: 'contacto',
  notas: 'notas',
  clasificacion: 'clasificacion',
  otros: 'otros',
} as const
