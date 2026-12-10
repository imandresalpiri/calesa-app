'use client'

import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import type { ElegidoParaLaFinal } from './ayudas-de-la-final'

type Props = {
  // «Cliente», «Vehículo».
  nombre: string
  elegido: ElegidoParaLaFinal | undefined
  // Por qué lo elegido no sirve (dejó de verse, es de otro origen): se marca en el campo.
  error: string | null
  buscador: ReactNode
  alCambiar: () => void
}

// Un dato que le falta a la cotización, elegido dentro del diálogo de marcar: el buscador o lo elegido con «Cambiar».
export function LoQueFalta({ nombre, elegido, error, buscador, alCambiar }: Props) {
  return (
    <div data-falta={nombre} className="grid min-w-0 gap-1 text-(length:--text-sm)">
      {elegido === undefined ? (
        buscador
      ) : (
        <p className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 [overflow-wrap:anywhere]">
            {nombre}: <strong>{elegido.nombre}</strong>
          </span>
          <Button variant="outline" size="sm" className="min-h-11 md:min-h-7" onClick={alCambiar}>
            Cambiar
          </Button>
        </p>
      )}
      {error === null ? null : (
        <p role="alert" className="text-(--color-peligro-ink)">
          {error}
        </p>
      )}
    </div>
  )
}
