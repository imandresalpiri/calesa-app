'use client'

import { useEffect, type RefObject } from 'react'
import { desplazamientoDeLaRueda } from '../fila'

// La rueda de arriba o abajo corre una fila de lado. El listener va a mano porque React los pone pasivos y aquí hay que frenar el desplazamiento de la página,
// sólo cuando la fila todavía puede moverse hacia ese lado (`desplazamientoDeLaRueda()`).
export function useRuedaDeLado(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const fila = ref.current
    if (fila === null) return
    const alGirar = (evento: WheelEvent) => {
      const cuanto = desplazamientoDeLaRueda(evento, fila)
      if (cuanto === null) return
      evento.preventDefault()
      fila.scrollLeft += cuanto
    }
    fila.addEventListener('wheel', alGirar, { passive: false })
    return () => {
      fila.removeEventListener('wheel', alGirar)
    }
  }, [ref])
}
