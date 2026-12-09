'use client'

import { createContext, use } from 'react'

export type NombreDeSaludoElegido = {
  // Lo que escribió en «¿Cómo te saludamos?» (null = sin elegir: manda el que sale de su perfil).
  elegido: string | null
  // Lo aplica al instante en la barra y lo guarda; sin conexión se guarda al volver.
  elegir: (nombre: string | null) => void
}

export const ContextoDelNombreDeSaludo = createContext<NombreDeSaludoElegido>({
  elegido: null,
  elegir: () => undefined,
})

export function useNombreDeSaludo(): NombreDeSaludoElegido {
  return use(ContextoDelNombreDeSaludo)
}
