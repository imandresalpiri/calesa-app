'use client'

import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { useAporteAlMenu } from '../../hoja/components/menu-de-la-guardada/use-aporte-al-menu'
import {
  CLAVE_DE_REVISION,
  PANEL_DE_RESTAURAR,
  PANEL_DE_REVISIONES,
} from '../hooks/urls-de-revisiones'
import { PanelDeRevisionesDiferido } from './diferidos'
import { RestaurarRevision } from './restaurar-revision'

type Props = {
  cotizacionId: string
  numero: number
  // La versión de la cotización (`actualizadoEn`).
  version: string
  // Quien mira la edita y no es la final.
  puedeRestaurar: boolean
}

const SIN_BOTON = { current: null }

// «Revisiones» de una guardada: su línea en el «⋯» de la cabecera, su panel con URL (`?panel=revisiones`) y la confirmación de «Restaurar esta…», que lo reemplaza.
// Recargar los abre, «atrás» los cierra y el foco vuelve al «⋯»; el código se pide la primera vez.
export function RevisionesDeLaCotizacion({ cotizacionId, numero, version, puedeRestaurar }: Props) {
  const panel = usePanelPorUrl(PANEL_DE_REVISIONES)
  const restaurar = usePanelPorUrl(PANEL_DE_RESTAURAR, [CLAVE_DE_REVISION])
  const montar = useAbiertoAlgunaVez(panel.abierto)
  const { botonRef } = useAporteAlMenu({
    revisiones: {
      tipo: 'accion',
      abre: true,
      alElegir: () => {
        panel.abrir()
      },
    },
  })
  const boton = botonRef ?? SIN_BOTON
  return (
    <>
      {montar ? (
        <PanelDeRevisionesDiferido
          abierto={panel.abierto}
          alCerrar={panel.cerrar}
          cotizacionId={cotizacionId}
          numero={numero}
          version={version}
          botonDeRevisiones={boton}
          alRestaurar={
            puedeRestaurar
              ? (revision) => {
                  restaurar.abrir({ [CLAVE_DE_REVISION]: String(revision) })
                }
              : null
          }
        />
      ) : null}
      <RestaurarRevision
        puede={puedeRestaurar}
        cotizacionId={cotizacionId}
        numero={numero}
        volverA={PANEL_DE_REVISIONES}
        focoAlCerrar={() => boton.current ?? true}
      />
    </>
  )
}
