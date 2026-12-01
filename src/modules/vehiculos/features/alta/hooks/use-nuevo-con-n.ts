'use client'

import { useAtajo } from '@/shared/ui/atajos'
import type { usePanelDeVehiculo } from './use-panel-de-vehiculo'

type Panel = Pick<
  ReturnType<typeof usePanelDeVehiculo>,
  'nuevoAbierto' | 'creado' | 'enEdicion' | 'abrirNuevo' | 'abrirOtro'
>

// `N` es de la pantalla del inventario, sin esperar el código del alta: abre «Nuevo» vehículo (con «Vehículo creado» abierto, «Crear otro
// vehículo») y, si no se puede (origen desactivado, sin permiso, el alta o la edición abiertas), no hace nada: no cae a «Nuevo lead». La ficha
// también la registra: desde ahí sólo se edita.
export function useNuevoConN(panel: Panel, puedeCrear: boolean) {
  useAtajo('nuevo', () => {
    if (!puedeCrear || panel.nuevoAbierto || panel.enEdicion !== null) {
      return
    }
    if (panel.creado === null) {
      panel.abrirNuevo()
    } else {
      panel.abrirOtro()
    }
  })
}
