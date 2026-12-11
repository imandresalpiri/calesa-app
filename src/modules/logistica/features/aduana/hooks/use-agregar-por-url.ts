'use client'

import { useApertura } from '@/shared/ui/use-apertura'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { useRevisionAlAbrir } from '@/shared/ui/use-revision-al-abrir'
import { PANEL_AGREGAR_VEHICULOS } from '../../../entities/aduana/paneles'

// El paso «Agregar vehículos» en la URL (`?panel=agregar-vehiculos&declaracion=<id>`): se puede recargar y «atrás» vuelve a la declaración. Sin permiso o con canal
// (`motivo`) no abre: se avisa y la URL se limpia, una vez.
export function useAgregarPorUrl(motivo: string | null) {
  const url = usePanelPorUrl(PANEL_AGREGAR_VEHICULOS)
  const apertura = useApertura(url.abierto)
  const rechazada = useRevisionAlAbrir(url.abierto ? String(apertura) : null, motivo, url.cerrar)
  return {
    abierto: url.abierto && !rechazada,
    abrir: () => {
      url.abrir()
    },
    cerrar: url.cerrar,
  }
}
