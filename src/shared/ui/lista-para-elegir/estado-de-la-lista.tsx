'use client'

import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/button'

export const NO_SE_PUDO_CARGAR = 'No se pudo cargar'

type Props = {
  error: boolean
  // Ya hay filas a la vista: no se dice nada más.
  hayFilas: boolean
  // Todavía no llegó ninguna respuesta que dibujar.
  esperando: boolean
  // Lo que se dice sin filas.
  vacio: ReactNode
  alReintentar: () => void
}

// Lo que ocupa la caja de una lista para elegir cuando no hay filas: el error con «Reintentar» (lo escrito y lo elegido quedan), el esqueleto o el vacío.
export function EstadoDeLaLista({ error, hayFilas, esperando, vacio, alReintentar }: Props) {
  if (error) {
    return (
      <div role="alert" className="grid justify-items-center gap-2 p-4 text-center">
        <p className="text-(length:--text-sm) text-(--color-peligro-ink)">{NO_SE_PUDO_CARGAR}</p>
        <Button type="button" variant="outline" className="min-h-11" onClick={alReintentar}>
          Reintentar
        </Button>
      </div>
    )
  }
  if (hayFilas) {
    return null
  }
  if (esperando) {
    return (
      <div aria-hidden className="grid gap-2 p-2" data-esqueleto="">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-14 animate-pulse rounded-(--radius-sm) bg-(--color-paper-dim)"
          />
        ))}
      </div>
    )
  }
  return (
    <div className="grid justify-items-center gap-2 p-4 text-center text-(length:--text-sm) text-(--color-ink-soft)">
      {vacio}
    </div>
  )
}
