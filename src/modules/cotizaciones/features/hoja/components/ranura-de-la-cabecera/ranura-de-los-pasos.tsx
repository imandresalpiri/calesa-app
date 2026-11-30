'use client'

import { use } from 'react'
import { ContextoDeLaRanuraDeLaCabecera } from './contexto'

// El lugar, dentro de la fila de pasos, de lo que sólo la hoja sabe dibujar («Privada»: su estado vive en la hoja nueva). `contents`: lo que llega por el portal es una
// tarjeta más de la grilla de la fila, con su `order`. Vacío no ocupa lugar.
export function RanuraDeLosPasos() {
  const ranura = use(ContextoDeLaRanuraDeLaCabecera)
  return <div ref={ranura?.ponerPasos} data-ranura-de-los-pasos="" className="contents" />
}
