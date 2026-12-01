'use client'

import { parseAsString, useQueryStates } from 'nuqs'
import { recordarQuienAbre } from '@/shared/ui/foco-de-quien-abre'
import { abrirConVuelta, useVueltaDelFoco } from '@/shared/ui/vuelta-del-foco'
import {
  CLAVE_DE_PANEL_DE_MENCION,
  type ClaseDelPanel,
} from '../../../entities/destinos-de-mencion'

const PARSERS = {
  evento: parseAsString,
  tarea: parseAsString,
  recordatorio: parseAsString,
  editar: parseAsString,
}

// Abre en `/chat` el panel de la agenda de un evento, una tarea o un recordatorio mencionado (`?evento=<id>`, `?tarea=<id>`, `?recordatorio=<id>`, las
// mismas claves que `/agenda`): la página lee el detalle por id con la sesión de quien mira (`shallow: false`) y dibuja `PanelesDeAgenda`. Abrir suma al
// historial («atrás» lo cierra); cerrarlo es cosa del panel. No toca `c`, `panel` ni `mencion`: la conversación abierta sigue igual.
export function usePanelDeAgendaPorUrl() {
  const [valores, escribir] = useQueryStates(PARSERS, { shallow: false })
  useVueltaDelFoco(CLAVE_DE_PANEL_DE_MENCION.evento, valores.evento !== null)
  useVueltaDelFoco(CLAVE_DE_PANEL_DE_MENCION.tarea, valores.tarea !== null)
  useVueltaDelFoco(CLAVE_DE_PANEL_DE_MENCION.recordatorio, valores.recordatorio !== null)
  return {
    abrir: (clase: ClaseDelPanel, id: string) => {
      recordarQuienAbre()
      const clave = CLAVE_DE_PANEL_DE_MENCION[clase]
      abrirConVuelta(
        clave,
        () =>
          escribir(
            { evento: null, tarea: null, recordatorio: null, editar: null, [clave]: id },
            { history: 'push' },
          ),
        valores[clave] === id,
      )
    },
  }
}
