'use client'

import { createContext, useContext } from 'react'

// Con qué abren la ficha completa las piezas de la ficha del vehículo (la foto de la cabecera y «Ver ficha completa» del «⋯»): lo da el proveedor, que es el único que llama
// al hook de la URL. Null fuera de él: quien lo pide no ofrece abrirla.
export const ContextoDeLaFichaCompleta = createContext<(() => void) | null>(null)

export function useAbrirLaFichaCompleta(): (() => void) | null {
  return useContext(ContextoDeLaFichaCompleta)
}
