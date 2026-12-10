'use client'

import { Aviso } from '@/shared/ui/aviso'
import { Button } from '@/shared/ui/button'
import type { ErrorApp } from '@/shared/lib/errores'

type Props = {
  // Cómo se llama la lista.
  titulo?: string
  // Las frases de los efectos; nulo mientras no llegan.
  frases: string[] | null
  error: ErrorApp | null
  alReintentar: () => void
}

// Lo que pasará, en frases, dentro de un diálogo de la final. Reserva su alto mientras lee: el pie no salta.
export function LoQuePasara({ titulo = 'Lo que pasará', frases, error, alReintentar }: Props) {
  if (error !== null) {
    return (
      <Aviso tono="peligro">
        <p>{error.mensaje}</p>
        <Button
          variant="outline"
          size="sm"
          className="mt-2 min-h-11 md:min-h-7"
          onClick={alReintentar}
        >
          Reintentar
        </Button>
      </Aviso>
    )
  }
  return frases === null ? (
    <p role="status" className="min-h-20 text-(length:--text-sm) text-(--color-ink-soft)">
      Mirando qué pasará…
    </p>
  ) : (
    <ul
      aria-label={titulo}
      data-lo-que-pasara=""
      className="grid min-h-20 list-disc content-start gap-1 pl-5 text-(length:--text-sm) [overflow-wrap:anywhere] text-(--color-ink)"
    >
      {frases.map((frase) => (
        <li key={frase}>{frase}</li>
      ))}
    </ul>
  )
}
