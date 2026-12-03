'use client'

import { useEffect, type RefObject } from 'react'
import { traerLaAbiertaALaVista } from './traer-la-abierta-a-la-vista'

// Deja a la vista la pestaña de la página en una fila de pestañas que se desplaza (la barra de Logística, el selector de origen): al dibujarse y cada vez que la fila cambia de tamaño (se
// gira el celular, se amplía el texto), como `PestanasConDesborde`.
export function useLaAbiertaALaVista(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const fila = ref.current
    if (!fila) {
      return
    }
    traerLaAbiertaALaVista(fila)
    const observador = new ResizeObserver(() => {
      traerLaAbiertaALaVista(fila)
    })
    observador.observe(fila)
    return () => {
      observador.disconnect()
    }
  }, [ref])
}
