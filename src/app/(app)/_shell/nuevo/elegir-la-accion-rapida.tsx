'use client'

import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { PANEL_ACCION_RAPIDA } from '@/shared/lib/claves-de-nuevo'
import type { ClaveDeNuevo } from './catalogo'
import { ModalDeLaAccionRapidaDiferido } from './diferidos'

// El modal de la acción rápida (`?panel=accion-rapida`), montado una sola vez en el marco: lo abren el «⋯» del botón del menú (que se dibuja dos veces, en la barra y
// en el menú del celular) y la tarjeta «Acción rápida» de `/perfil`. Se pide al abrirse la primera vez y ya no se desmonta: el cierre se desliza.
export function ElegirLaAccionRapida({ opciones }: { opciones: readonly ClaveDeNuevo[] }) {
  const panel = usePanelPorUrl(PANEL_ACCION_RAPIDA)
  const montado = useAbiertoAlgunaVez(panel.abierto)
  return montado ? (
    <ModalDeLaAccionRapidaDiferido
      abierto={panel.abierto}
      alCerrar={panel.cerrar}
      opciones={opciones}
    />
  ) : null
}
