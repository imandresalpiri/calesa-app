'use client'

import { StarIcon, StrikethroughIcon } from 'lucide-react'
import { cn } from 'cn'
import type { Marcas } from '../../marcas/hooks/use-marcas'

const BOTON =
  'inline-flex size-[44px] shrink-0 items-center justify-center rounded-(--radius-md) text-(--color-ink-soft) outline-none hover:bg-(--color-surface-3) hover:text-(--color-ink) focus-visible:shadow-(--shadow-focus) disabled:opacity-60 md:size-8'

// Tachar y favorito de quien mira, como botones de la tarjeta (los mismos pedidos que del «⋯»: `useMarcas` es de la tarjeta y los comparte).
// Son interruptores con su estado (`aria-pressed`) y nombre dicho con texto; el favorito lleva la estrella llena. El favorito va junto al nombre y
// tachar, al pie.
export function BotonFavorito({ marcas, nombre }: { marcas: Marcas; nombre: string }) {
  const { esFavorito } = marcas.marcas
  return (
    <button
      type="button"
      aria-pressed={esFavorito}
      aria-label={`Favorito: ${nombre}`}
      title={esFavorito ? 'Quitar de favoritos' : 'Marcar como favorito'}
      disabled={marcas.enCurso.favorito}
      className={cn(BOTON, esFavorito && 'text-(--color-aviso-ink)')}
      onClick={() => void marcas.favorito(!esFavorito)}
    >
      <StarIcon aria-hidden className={cn('size-4', esFavorito && 'fill-current')} />
    </button>
  )
}

export function BotonTachar({ marcas, nombre }: { marcas: Marcas; nombre: string }) {
  const { estaTachado } = marcas.marcas
  return (
    <button
      type="button"
      aria-pressed={estaTachado}
      aria-label={`Tachar a ${nombre}`}
      title={estaTachado ? 'Quitar el tachado' : 'Tachar'}
      disabled={marcas.enCurso.tachado}
      className={cn(BOTON, estaTachado && 'bg-(--color-surface-3) text-(--color-ink)')}
      onClick={() => void marcas.tachado(!estaTachado)}
    >
      <StrikethroughIcon aria-hidden className="size-4" />
    </button>
  )
}
