'use client'

import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { PANEL_QUITAR_FINAL } from '../../../entities/final/url'
import { useAporteAlMenu } from '../../hoja/components/menu-de-la-guardada'
import { ConfirmarQuitarFinalDiferido } from './diferidos'

type Props = { id: string; numero: number; actualizadoEn: string }

// «Quitar final…» en el «⋯» de una final y su confirmación en `?panel=quitar-final` (la abre también el botón de la franja). El foco vuelve a ese botón.
export function QuitarFinalDelMenu({ id, numero, actualizadoEn }: Props) {
  const url = usePanelPorUrl(PANEL_QUITAR_FINAL)
  const montar = useAbiertoAlgunaVez(url.abierto)
  const { botonRef } = useAporteAlMenu({
    'quitar-final': {
      tipo: 'accion',
      motivo: null,
      abre: true,
      alElegir: () => {
        url.abrir()
      },
    },
  })
  return montar ? (
    <ConfirmarQuitarFinalDiferido
      abierto={url.abierto}
      alCerrar={url.cerrar}
      id={id}
      numero={numero}
      actualizadoEn={actualizadoEn}
      focoAlCerrar={() =>
        document.querySelector<HTMLElement>('[data-boton-quitar-final]') ??
        botonRef?.current ??
        true
      }
    />
  ) : null
}
