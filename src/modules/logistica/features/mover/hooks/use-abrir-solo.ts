'use client'

import { useEffect, useRef } from 'react'
import type { TipoDeDialogo } from '../../../entities/mover/dialogo-de-que-falta'

export type LoQueSeAbreSolo = { clave: string; tipo: TipoDeDialogo; destino: string }

// El modal que se abre sin tocar nada, una sola vez: la primera fase de «La ganamos» o el destino que pidió el botón del siguiente (`?destino=` de un ítem). Si ya hay un
// modal en la URL (se recargó con él abierto), cuenta como abierto: cerrarlo no lo vuelve a abrir.
export function useAbrirSolo(
  objetivo: LoQueSeAbreSolo | null,
  hayModal: boolean,
  abrir: (tipo: TipoDeDialogo, destino: string) => void,
) {
  const hechos = useRef(new Set<string>())
  useEffect(() => {
    if (objetivo === null || hechos.current.has(objetivo.clave)) return
    hechos.current.add(objetivo.clave)
    if (!hayModal) abrir(objetivo.tipo, objetivo.destino)
  })
}
