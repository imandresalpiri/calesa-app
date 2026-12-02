'use client'

import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import type { OpcionDelCampoActivo } from '../../../entities/campo-activo-del-alta'
import { PANEL_NUEVO_VEHICULO_ABRE_EN } from '../../../entities/campo-activo-del-perfil'
import { ModalDelNuevoVehiculoDiferido } from './diferidos'

type Props = { elegidos: Readonly<Record<string, OpcionDelCampoActivo>>; cuantos: number }

// El modal «Nuevo vehículo abre en» de `/perfil`, una vez por página: lo abre el «⋯» de la tarjeta Preferencias (`equipo` sólo conoce su panel).
export function NuevoVehiculoAbreEn({ elegidos, cuantos }: Props) {
  const panel = usePanelPorUrl(PANEL_NUEVO_VEHICULO_ABRE_EN)
  const montar = useAbiertoAlgunaVez(panel.abierto)
  return montar ? (
    <ModalDelNuevoVehiculoDiferido
      abierto={panel.abierto}
      alCerrar={panel.cerrar}
      elegidos={elegidos}
      cuantos={cuantos}
    />
  ) : null
}
