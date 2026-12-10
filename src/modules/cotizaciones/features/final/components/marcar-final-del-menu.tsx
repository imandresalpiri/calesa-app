'use client'

import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { PANEL_MARCAR_FINAL } from '../../../entities/final/url'
import { useAporteAlMenu } from '../../hoja/components/menu-de-la-guardada'
import { ConfirmarMarcarFinalDiferido } from './diferidos'

type Props = {
  id: string
  numero: number
  // Una privada: la confirmación dice que deja de serlo.
  privada: boolean
}

// «Marcar final…» (4.25-2): su línea en el «⋯» de la cabecera de la guardada y su confirmación en `?panel=marcar-final`: recargar lo abre y «atrás» lo cierra; el foco
// vuelve al botón «Marcar final» de la cabecera o, sin él, al «⋯». El diálogo se pide al abrirse: el JS en frío de `/cotizaciones/[id]` está al tope
// (`e2e/presupuesto-js.spec.ts`).
export function MarcarFinalDelMenu({ id, numero, privada }: Props) {
  const url = usePanelPorUrl(PANEL_MARCAR_FINAL)
  const montar = useAbiertoAlgunaVez(url.abierto)
  const { botonRef } = useAporteAlMenu({
    final: {
      tipo: 'accion',
      motivo: null,
      abre: true,
      alElegir: () => {
        url.abrir()
      },
    },
  })
  return montar ? (
    <ConfirmarMarcarFinalDiferido
      abierto={url.abierto}
      alCerrar={url.cerrar}
      id={id}
      numero={numero}
      privada={privada}
      focoAlCerrar={() =>
        document.querySelector<HTMLElement>('[data-boton-marcar-final]') ??
        botonRef?.current ??
        true
      }
    />
  ) : null
}
