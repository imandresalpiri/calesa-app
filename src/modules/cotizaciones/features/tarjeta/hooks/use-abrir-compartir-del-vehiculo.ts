'use client'

import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { CLAVE_DE_LA_FILA } from '../../../entities/accion-de-fila-en-la-url'
import { PANEL_DE_COMPARTIR_DEL_VEHICULO } from '../../../entities/tarjeta/compartir/url'

// Abre «Compartir» de un vehículo (`?panel=compartir-vehiculo&para=<id del vehículo>`): lo usan el «⋯» de la lista y el de la ficha.
export function useAbrirCompartirDelVehiculo() {
  const url = usePanelPorUrl(PANEL_DE_COMPARTIR_DEL_VEHICULO, [CLAVE_DE_LA_FILA])
  return (vehiculoId: string) => {
    url.abrir({ [CLAVE_DE_LA_FILA]: vehiculoId })
  }
}
