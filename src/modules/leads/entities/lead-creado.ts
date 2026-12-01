// El modal «Lead creado · <nombre>» (`?panel=lead-creado&para=<id>`), que sigue a «Crear lead»: qué dice y qué ofrece. Nada de React. Lo lee
// el shell en toda pantalla: sin zod ni otra entidad.
import type { NumerosDeLead } from '@/shared/lib/numeros-de-lead'

// La misma clave `panel` que el alta (nunca están los dos) y el lead en `para`, como las acciones de una fila del listado.
export const PANEL_LEAD_CREADO = 'lead-creado'
export const CLAVE_DEL_LEAD_CREADO = 'para'

const FORMA_DE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// El id del lead de «Lead creado» si la URL lo abre (`panel` es el suyo y `para` tiene forma de id); si no, nulo. Viene de la URL: sólo
// elige qué leer, y la RLS decide si llega.
export function creadoDeLaUrl(panel: string | null, para: string | null): string | null {
  return panel === PANEL_LEAD_CREADO && para !== null && FORMA_DE_ID.test(para) ? para : null
}

export type LeadCreado = {
  id: string
  nombre: string
  numeros: NumerosDeLead
  // Se tomó del limbo en vez de crearse.
  adoptado: boolean
  // Recién creado o tomado siempre es de quien lo guardó; tras recargar lo dice la base.
  enCartera: boolean
}

// «Lead creado · Ana Quispe» o «Lead tomado · Ana Quispe».
export function tituloDeLeadCreado(lead: Pick<LeadCreado, 'nombre' | 'adoptado'>): string {
  return `Lead ${lead.adoptado ? 'tomado' : 'creado'} · ${lead.nombre}`
}

// «Anotar el primer seguimiento» se ofrece a quien puede anotar en ese lead: `leads.editar` y el lead en su cartera (clase 1). Sin eso,
// «Ver la ficha» es la principal.
export function puedeAnotarElPrimerSeguimiento(
  puedeEditar: boolean,
  lead: Pick<LeadCreado, 'enCartera'>,
): boolean {
  return puedeEditar && lead.enCartera
}
