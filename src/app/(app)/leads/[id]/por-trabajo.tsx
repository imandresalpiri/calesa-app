import { puede } from '@/modules/equipo'
import { leerFichaDelClientePorTrabajo, puedeAbrirPorTrabajo } from '@/modules/leads'
import { FichaDelClientePorTrabajo, LeadNoDisponible } from '@/modules/leads/pantallas/ficha'
import { datosO } from '@/shared/lib/errores'
import type { Permisos } from '@/shared/lib/permisos'

// La ficha del cliente por trabajo (docs/GLOSARIO.md): lo que se intenta cuando la ficha normal no llegó (o no hay `leads.ver`). Sin las claves no se
// le pregunta a la base; sin razón, o con el lead en la papelera o sin dueño, es «no disponible» como un lead que no existe.
export async function PorTrabajo({ id, permisos }: { id: string; permisos: Permisos }) {
  const datos = puedeAbrirPorTrabajo(permisos)
    ? datosO(await leerFichaDelClientePorTrabajo(id))
    : null
  return datos ? (
    <FichaDelClientePorTrabajo {...datos} />
  ) : (
    <LeadNoDisponible sinLeads={!puede(permisos, 'leads.ver')} />
  )
}
