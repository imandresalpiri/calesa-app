'use client'

import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import type { TarjetaDeTotal } from '../../../entities/hoja'
import type { RespuestaDeRecalculo } from '../../../entities/recalculo'
import { PANEL_DE_AYUDA_DEL_TOTAL } from '../hooks/urls-de-la-hoja'
import { ModalDeAyudaDelTotalDiferido } from './diferidos'

// La ayuda del total (`?panel=ayuda-del-total`), una sola vez por hoja aunque haya dos totales: recargar la abre y «atrás» la cierra. Sin ayuda, nada. En par no hay
// una respuesta que contar: va sólo el texto.
export function AyudaDelTotalDeLaHoja({
  tarjeta,
  respuesta,
  enPar = false,
}: {
  tarjeta: TarjetaDeTotal
  respuesta: RespuestaDeRecalculo | null
  enPar?: boolean
}) {
  const panel = usePanelPorUrl(PANEL_DE_AYUDA_DEL_TOTAL)
  const montar = useAbiertoAlgunaVez(panel.abierto)
  return montar && tarjeta.ayuda ? (
    <ModalDeAyudaDelTotalDiferido
      abierto={panel.abierto}
      alCerrar={panel.cerrar}
      ayuda={tarjeta.ayuda}
      aparte={enPar ? [] : tarjeta.secundarios}
      respuesta={respuesta}
    />
  ) : null
}
