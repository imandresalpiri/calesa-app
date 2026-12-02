'use client'

import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import {
  PANEL_NUEVO_VEHICULO_ABRE_EN,
  type OrigenEnElPerfil,
} from '../../../entities/campo-activo-del-perfil'
import { ModalDelNuevoVehiculoDiferido } from './diferidos'

type Props = { origenes: readonly OrigenEnElPerfil[]; apibara: boolean }

// El modal «Nuevo vehículo abre en» de `/perfil`, una vez por página: lo abre el «⋯» de la tarjeta Preferencias (`equipo` sólo conoce su panel).
export function NuevoVehiculoAbreEn({ origenes, apibara }: Props) {
  const panel = usePanelPorUrl(PANEL_NUEVO_VEHICULO_ABRE_EN)
  const montar = useAbiertoAlgunaVez(panel.abierto)
  return montar ? (
    <ModalDelNuevoVehiculoDiferido
      abierto={panel.abierto}
      alCerrar={panel.cerrar}
      origenes={origenes}
      apibara={apibara}
    />
  ) : null
}
