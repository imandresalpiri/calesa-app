'use client'

import { useSyncExternalStore } from 'react'
import { saludoDelMomento, type Saludo } from '../../../entities/saludo'

const CADA_CUANTO_SE_MIRA_LA_HORA = 30_000

// Con la pestaña abierta, el saludo cambia solo al cruzar la hora; al volver a ella (un equipo dormido) se mira de una.
function suscribir(avisar: () => void): () => void {
  const reloj = setInterval(avisar, CADA_CUANTO_SE_MIRA_LA_HORA)
  document.addEventListener('visibilitychange', avisar)
  return () => {
    clearInterval(reloj)
    document.removeEventListener('visibilitychange', avisar)
  }
}

// El saludo según la hora del dispositivo. En el servidor y al hidratar no se sabe: `null`.
export function useSaludoDelMomento(): Saludo | null {
  return useSyncExternalStore(
    suscribir,
    () => saludoDelMomento(new Date()),
    () => null,
  )
}
