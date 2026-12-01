'use client'

import type { FilaDeLead } from '../../../entities/listado'
import { MenuDeLead, MenuDeLeadConMarcas } from '../../marcas/components/menu-de-lead'
import type { Marcas } from '../../marcas/hooks/use-marcas'
import { useIrALasOportunidades } from '../../oportunidades/hooks/use-ir-a-las-oportunidades'
import {
  accionesDelMenu,
  editarDelMenu,
  rutasDelMenu,
  type ParaMarcar,
  verOportunidadesDelMenu,
} from './tipos'

// El «⋯» de un lead en la fila de la tabla o en la tarjeta de la lista: la lista única (`entities/acciones-de-lead.ts`) con lo que cada
// acción hace desde el listado. Lo de cada fila sale de lo que la página trajo una vez (`ParaMarcar`): ningún pedido por fila.
// La tarjeta que ya tiene sus marcas en un `useMarcas` (las comparte con su estrella y su «Tachar») las pasa; la fila las lleva por su cuenta.
export function MenuDeLaFila({
  lead,
  marcar,
  marcas,
}: {
  lead: FilaDeLead
  marcar: ParaMarcar
  marcas?: Marcas
}) {
  const irALasOportunidades = useIrALasOportunidades()
  const rutas = rutasDelMenu(marcar, lead)
  const comunes = {
    leadId: lead.id,
    nombre: lead.nombre,
    etiquetas: marcar.etiquetas,
    alGestionar: marcar.alGestionar,
    puedeEnviar: marcar.eliminables.includes(lead.id),
    paraCotizar: rutas.paraCotizar,
    acciones: accionesDelMenu(marcar, lead),
    verOportunidades: verOportunidadesDelMenu(irALasOportunidades, lead),
    editar: editarDelMenu(marcar, lead),
    paraActividad: rutas.paraActividad,
  }
  return marcas ? (
    <MenuDeLeadConMarcas {...comunes} marcas={marcas} />
  ) : (
    <MenuDeLead {...comunes} marcas={lead.marcas} />
  )
}
