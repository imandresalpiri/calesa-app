'use client'

import type { Embudo } from '../../../entities/embudo'
import type { OportunidadDelLead } from '../../../entities/oportunidad'
import { tableroDelLead } from '../../../entities/tablero-del-lead'
import { useEmbudoDelBloque } from './use-embudo-del-bloque'
import { useOportunidades } from './use-oportunidades'

type Entrada = {
  leadId: string
  inicial: readonly OportunidadDelLead[]
  hayMas: boolean
  embudos: readonly Embudo[]
  // El embudo que se ve al empezar (el que la persona dejó la última vez en la ficha; en el modal de la lista, el que eligió el modal), o nada.
  embudoRecordado: string | null
}

// Lo del bloque «Oportunidades», en la ficha y en el modal de la lista: las oportunidades de quien mira sobre el lead (mover, eliminar con
// «Deshacer»), el embudo elegido y su tablero.
export function useBloqueDeOportunidades({
  leadId,
  inicial,
  hayMas,
  embudos,
  embudoRecordado,
}: Entrada) {
  const oportunidades = useOportunidades(leadId, { oportunidades: inicial, hayMas }, embudos)
  const { embudo, elegir } = useEmbudoDelBloque(embudos, embudoRecordado)
  const tablero = embudo
    ? tableroDelLead({ lista: oportunidades.lista, hayMas: oportunidades.hayMas, embudo, leadId })
    : null
  return { oportunidades, embudo, elegir, tablero }
}

export type BloqueDeOportunidades = ReturnType<typeof useBloqueDeOportunidades>
