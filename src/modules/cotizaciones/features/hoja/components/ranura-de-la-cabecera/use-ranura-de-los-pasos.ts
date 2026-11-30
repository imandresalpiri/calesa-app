'use client'

import { use } from 'react'
import { ContextoDeLaRanuraDeLaCabecera } from './contexto'

// Dónde va la tarjeta propia de la hoja en la fila de pasos: `undefined` sin el proveedor (el lienzo del editor, las pruebas: en su lugar); nulo mientras la ranura de los
// pasos no se montó; el elemento cuando está.
export function useRanuraDeLosPasos(): HTMLElement | null | undefined {
  const ranura = use(ContextoDeLaRanuraDeLaCabecera)
  return ranura === null ? undefined : ranura.pasos
}
