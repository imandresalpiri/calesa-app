'use client'

import type { KeyboardEvent } from 'react'
import type { Direccion, Tamano } from '@/shared/lib/rejilla/rejilla'

type Acciones = {
  // Alt+flechas: una celda en esa dirección (o lo que sea un paso para quien la usa: un lugar de una lista, una fila).
  alMover: (direccion: Direccion) => void
  // Alt+Shift+← / →: una columna menos o más; Alt+Shift+↑ / ↓: una fila menos o más.
  alCambiarTamano: (lado: keyof Tamano, paso: -1 | 1) => void
  // Esc con la pieza elegida: la suelta.
  alSoltar: (() => void) | null
}

const DIRECCIONES: Readonly<Record<string, Direccion>> = {
  ArrowLeft: 'izquierda',
  ArrowRight: 'derecha',
  ArrowUp: 'arriba',
  ArrowDown: 'abajo',
}

// Las teclas del botón de una pieza del lienzo de un editor con rejilla libre (la hoja, el acomodo del alta). Sólo con el foco en el botón mismo (`e.target === e.currentTarget`): lo que se tipea en otro lado no mueve nada.
export function useTeclasDeLaPieza({ alMover, alCambiarTamano, alSoltar }: Acciones) {
  return (e: KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return
    if (e.key === 'Escape' && alSoltar !== null) {
      e.preventDefault()
      alSoltar()
      return
    }
    const direccion = DIRECCIONES[e.key]
    if (!e.altKey || direccion === undefined) return
    if (!e.shiftKey) {
      e.preventDefault()
      alMover(direccion)
      return
    }
    e.preventDefault()
    const lado = direccion === 'izquierda' || direccion === 'derecha' ? 'ancho' : 'alto'
    alCambiarTamano(lado, direccion === 'izquierda' || direccion === 'arriba' ? -1 : 1)
  }
}
