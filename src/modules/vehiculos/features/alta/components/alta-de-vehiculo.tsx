'use client'

import { useCallback, useLayoutEffect, useRef } from 'react'
import { focoDeQuienAbrio } from '@/shared/ui/foco-de-quien-abre'
import { useAlGuardarDelAlta } from '../hooks/use-al-guardar-del-alta'
import { usePanelDeVehiculo } from '../hooks/use-panel-de-vehiculo'
import type { DatosDelAlta } from './alta-cargada'
import { CuerpoDelAlta } from './cuerpo-del-alta'
import { ModalDelAlta } from './modal-del-alta'

type Props = DatosDelAlta & {
  // `?panel=nuevo` con permiso de alta en este origen (si no, la URL no abre nada).
  abierto: boolean
}

// El foco al cerrar: al pasar a «Vehículo creado» no vuelve (lo toma el que se abre); si no, a quien abrió el alta («Nuevo», la fila vacía).
function useFocoAlCerrar(abierto: boolean) {
  const pasando = useRef(false)
  useLayoutEffect(() => {
    if (abierto) {
      pasando.current = false
    }
  }, [abierto])
  const foco = useCallback(() => (pasando.current ? false : focoDeQuienAbrio()), [])
  const pasarAOtroPanel = useCallback(() => {
    pasando.current = true
  }, [])
  return { foco, pasarAOtroPanel }
}

// El alta de vehículo del inventario (`?panel=nuevo`): el modal del alta (`<ModalDelAlta>`), con «Vehículo creado»
// (`modal-de-vehiculo-creado.tsx`) como lo que sigue a crear.
export function AltaDeVehiculo({ abierto, ...datos }: Props) {
  const panel = usePanelDeVehiculo()
  const { origen } = datos
  const { foco, pasarAOtroPanel } = useFocoAlCerrar(abierto)
  const alGuardar = useAlGuardarDelAlta({ origen, panel, pasarAOtroPanel })
  return (
    <ModalDelAlta
      abierto={abierto}
      origen={origen}
      alCerrar={panel.cerrar}
      focoAlCerrar={foco}
      pasarAOtroPanel={pasarAOtroPanel}
    >
      <CuerpoDelAlta {...datos} abierto={abierto} destino={{ cerrar: panel.cerrar, alGuardar }} />
    </ModalDelAlta>
  )
}
