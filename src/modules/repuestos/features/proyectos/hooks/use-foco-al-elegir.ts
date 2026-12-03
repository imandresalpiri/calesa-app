'use client'

import { useRef } from 'react'

// El foco de un campo que alterna entre su lista y la tarjeta de lo elegido: al elegir va a «Cambiar»; al cambiar, al buscador. Sólo cuando lo pide la
// persona: lo que llega puesto (el lead del vehículo) no mueve el foco.
export function useFocoAlElegir() {
  const cambiar = useRef<HTMLButtonElement>(null)
  const contenedor = useRef<HTMLDivElement>(null)
  return {
    cambiar,
    contenedor,
    aCambiar: () => {
      setTimeout(() => cambiar.current?.focus(), 0)
    },
    alBuscador: () => {
      setTimeout(() => contenedor.current?.querySelector('input')?.focus(), 0)
    },
  }
}
