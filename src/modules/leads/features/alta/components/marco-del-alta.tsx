'use client'

import { useCallback, useLayoutEffect, useRef, type ReactNode } from 'react'
import { usePanelDeAlta } from '../hooks/use-panel-de-alta'
import { ModalDeTarjetas } from './modal-de-tarjetas'

// Quién tenía el foco cuando se abrió el alta (el botón «Nuevo», la acción rápida): adonde vuelve al cerrar «Lead creado», que se abre
// cuando ese botón ya no tiene el foco. Uno por pestaña, como el alta.
let quienAbrio: HTMLElement | null = null

export function focoDeQuienAbrioElAlta(): HTMLElement | true {
  return quienAbrio?.isConnected ? quienAbrio : true
}

// El foco de antes de abrir, salvo que venga de otro diálogo («Crear otro lead» de «Lead creado»): ahí sigue valiendo el de la primera vez.
function anotarQuienAbrio() {
  const activo = document.activeElement
  if (
    activo instanceof HTMLElement &&
    activo !== document.body &&
    !activo.closest('[role="dialog"]')
  ) {
    quienAbrio = activo
  }
}

// El foco al cerrar: al pasar a otro panel («Lead creado», la ficha) no vuelve (lo toma el que se abre). Abierto con `?elegir=` desde el «+»
// del panel del cliente, quien lo abrió ya no existe: vuelve a la barra «Cliente» (`data-elige`). Si no, a quien lo abrió, como siempre.
function useFocoAlCerrar(abierto: boolean, paraElegir: string | null) {
  const pasando = useRef(false)
  // El último `?elegir=` visto con el alta abierta: al cerrar (y al guardar) la URL ya no lo trae.
  const elegida = useRef<string | null>(null)
  useLayoutEffect(() => {
    if (abierto) {
      pasando.current = false
      elegida.current = paraElegir
      anotarQuienAbrio()
    }
  }, [abierto, paraElegir])
  // Funciones estables: el modal no se entera de un cambio que no hay.
  const foco = useCallback(() => {
    if (pasando.current) {
      return false
    }
    return elegida.current === null
      ? true
      : (document.querySelector<HTMLElement>(`[data-elige="${elegida.current}"]`) ?? true)
  }, [])
  const pasarAOtroPanel = useCallback(() => {
    pasando.current = true
  }, [])
  return { foco, pasarAOtroPanel }
}

// «Nuevo lead» (`?panel=nuevo-lead`) en el modal de las tarjetas. Está montado siempre y cerrado: así lo escrito no se pierde al cerrarlo.
export function MarcoDelAlta({ children }: { children: ReactNode }) {
  const panel = usePanelDeAlta()
  const { foco, pasarAOtroPanel } = useFocoAlCerrar(panel.abierto, panel.paraElegir)
  return (
    <ModalDeTarjetas
      abierto={panel.abierto}
      titulo="Nuevo lead"
      alCerrar={panel.cerrar}
      focoAlCerrar={foco}
      pasarAOtroPanel={pasarAOtroPanel}
    >
      {children}
    </ModalDeTarjetas>
  )
}
