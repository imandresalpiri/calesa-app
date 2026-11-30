'use client'

import { createContext, use } from 'react'
import type { ClaveDeNuevo } from '@/shared/lib/claves-de-nuevo'

export type AccionRapidaGuardada = {
  // Lo que eligió la persona (null = nunca eligió). Que todavía la pueda hacer lo decide quien la dibuja (`accionRapidaEfectiva`).
  guardada: ClaveDeNuevo | null
  // La aplica al instante y la guarda; sin conexión se guarda al volver.
  elegir: (clave: ClaveDeNuevo) => void
  // Lo último elegido todavía no quedó guardado (guardando, o esperando la red).
  sinGuardar: boolean
}

export const ContextoDeLaAccionRapida = createContext<AccionRapidaGuardada>({
  guardada: null,
  elegir: () => undefined,
  sinGuardar: false,
})

export function useAccionRapida(): AccionRapidaGuardada {
  return use(ContextoDeLaAccionRapida)
}
