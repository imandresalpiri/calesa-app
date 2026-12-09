'use client'

import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { CLAVE_PARA } from '../../../entities/acciones-de-fila'
import { PANEL_EMBUDOS_DEL_LEAD } from '../../../entities/oportunidad'

// Los embudos de un lead desde su tarjeta de `/leads` (`?panel=embudos-del-lead&para=<leadId>`). Lo monta la lista una vez, no una por tarjeta.
// Abrir suma al historial («atrás» lo cierra).
export function usePanelDeEmbudosDelLead() {
  const panel = usePanelPorUrl(PANEL_EMBUDOS_DEL_LEAD, [CLAVE_PARA])
  return {
    abierto: panel.abierto,
    leadId: panel.valor(CLAVE_PARA),
    abrir: (leadId: string) => {
      panel.abrir({ [CLAVE_PARA]: leadId })
    },
    cerrar: panel.cerrar,
  }
}

export type PanelDeEmbudosDelLead = ReturnType<typeof usePanelDeEmbudosDelLead>
