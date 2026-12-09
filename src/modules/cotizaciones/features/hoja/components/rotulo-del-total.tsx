'use client'

import { CircleHelpIcon } from 'lucide-react'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { PANEL_DE_AYUDA_DEL_TOTAL } from '../hooks/urls-de-la-hoja'
import { BOTON_DE_AYUDA_DEL_TOTAL, ETIQUETA_DEL_TOTAL, ROTULO_CON_AYUDA } from './clases-del-total'

const QUE_INCLUYE = 'Qué incluye el total'

function BotonDeAyudaDelTotal() {
  const { abrir } = usePanelPorUrl(PANEL_DE_AYUDA_DEL_TOTAL)
  return (
    <button
      type="button"
      aria-label={QUE_INCLUYE}
      title={QUE_INCLUYE}
      onClick={() => {
        abrir()
      }}
      className={BOTON_DE_AYUDA_DEL_TOTAL}
    >
      <CircleHelpIcon className="size-4" aria-hidden />
    </button>
  )
}

// El rótulo de la tarjeta del total y, si el total tiene ayuda (glosario: «Ayuda del total»), su «?» al lado: el texto no va en la tarjeta, lo abre el modal.
export function RotuloDelTotal({ etiqueta, conAyuda }: { etiqueta: string; conAyuda: boolean }) {
  const rotulo = <span className={ETIQUETA_DEL_TOTAL}>{etiqueta}</span>
  return conAyuda ? (
    <div className={ROTULO_CON_AYUDA}>
      {rotulo}
      <BotonDeAyudaDelTotal />
    </div>
  ) : (
    rotulo
  )
}
