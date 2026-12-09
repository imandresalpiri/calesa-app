'use client'

import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import type { EstadoDeLaCotizacion } from '../../../entities/final/estado'
import { PANEL_DE_ESTADO_DE_LA_COTIZACION } from '../../hoja/hooks/urls-de-la-hoja'
import { ModalDeEstadoDiferido } from './diferidos'

// El modal del paso «Hoja» (`?panel=estado-de-la-cotizacion`): lo abre el paso (`PasosDeLaHoja`), recargar lo abre y «atrás» lo cierra. Su código se pide al abrirse.
export function EstadoDeLaCotizacionEnLaHoja({ estado }: { estado: EstadoDeLaCotizacion }) {
  const panel = usePanelPorUrl(PANEL_DE_ESTADO_DE_LA_COTIZACION)
  const montar = useAbiertoAlgunaVez(panel.abierto)
  return montar ? (
    <ModalDeEstadoDiferido abierto={panel.abierto} alCerrar={panel.cerrar} estado={estado} />
  ) : null
}
