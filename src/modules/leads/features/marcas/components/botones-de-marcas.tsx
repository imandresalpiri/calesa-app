'use client'

import { StarIcon, StrikethroughIcon } from 'lucide-react'
import { cn } from 'cn'
import type { Marcas } from '../hooks/use-marcas'

const BOTON =
  'inline-flex size-[44px] shrink-0 items-center justify-center rounded-(--radius-md) text-(--color-ink-soft) outline-none hover:bg-(--color-surface-3) hover:text-(--color-ink) focus-visible:shadow-(--shadow-focus) disabled:opacity-60 md:size-8'

type Props = {
  // Las de quien mira, ya en un `useMarcas`: las comparten con el «⋯».
  marcas: Marcas
  // El nombre accesible: quien lo pone dice de quién es («Favorito: Ana» en una lista; «Marcar como favorito» en la ficha).
  etiqueta: string
}

// Favorito y tachar de quien mira, como botones (los mismos pedidos que los del «⋯»): los de la tarjeta de `/leads` y los de la franja de la
// ficha. Son interruptores con su estado (`aria-pressed`) y nombre dicho con texto; el favorito lleva la estrella llena.
export function BotonFavorito({ marcas, etiqueta }: Props) {
  const { esFavorito } = marcas.marcas
  return (
    <button
      type="button"
      aria-pressed={esFavorito}
      aria-label={etiqueta}
      title={esFavorito ? 'Quitar de favoritos' : 'Marcar como favorito'}
      disabled={marcas.enCurso.favorito}
      className={cn(BOTON, esFavorito && 'text-(--color-aviso-ink)')}
      onClick={() => void marcas.favorito(!esFavorito)}
    >
      <StarIcon aria-hidden className={cn('size-4', esFavorito && 'fill-current')} />
    </button>
  )
}

export function BotonTachar({ marcas, etiqueta }: Props) {
  const { estaTachado } = marcas.marcas
  return (
    <button
      type="button"
      aria-pressed={estaTachado}
      aria-label={etiqueta}
      title={estaTachado ? 'Quitar el tachado' : 'Tachar'}
      disabled={marcas.enCurso.tachado}
      className={cn(BOTON, estaTachado && 'bg-(--color-surface-3) text-(--color-ink)')}
      onClick={() => void marcas.tachado(!estaTachado)}
    >
      <StrikethroughIcon aria-hidden className="size-4" />
    </button>
  )
}
