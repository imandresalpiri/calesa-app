'use client'

import { createContext, useContext, useEffect } from 'react'

// El panel de la declaración se dibuja antes de leerla: lo de adentro, ya leído, le pone el título.
export const ContextoDelTitulo = createContext<(titulo: string | null) => void>(() => undefined)

export function useTituloDelPanel(titulo: string): void {
  const poner = useContext(ContextoDelTitulo)
  useEffect(() => {
    poner(titulo)
    return () => {
      poner(null)
    }
  }, [poner, titulo])
}
