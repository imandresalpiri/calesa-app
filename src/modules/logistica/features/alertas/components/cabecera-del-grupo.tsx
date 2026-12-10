import type { Route } from 'next'
import Link from 'next/link'
import { cn } from 'cn'
import { ChevronRightIcon } from 'lucide-react'
import { URGENCIA_DE_LOS_GRUPOS, type GrupoDeLaBandeja } from '../../../entities/alertas/grupos'
import { ICONO_DE_LOS_GRUPOS, TINTE_DE_LA_URGENCIA } from './aspecto-del-grupo'

type Props = {
  grupo: GrupoDeLaBandeja
  titulo: string
  // La cantidad ya con su tope («37», «100+»); sin ella (el grupo no cargó) no hay pastilla.
  cantidad?: string | null
  // «Ver todos», sólo si hay más filas que las que se ven.
  verTodos?: string | null
}

// La cabecera de un grupo: su ícono, el título, la cantidad en una pastilla del color de su urgencia y «Ver todos ›». De alto fijo, igual en el esqueleto.
export function CabeceraDelGrupo({ grupo, titulo, cantidad, verTodos }: Props) {
  const Icono = ICONO_DE_LOS_GRUPOS[grupo]
  const tinte = TINTE_DE_LA_URGENCIA[URGENCIA_DE_LOS_GRUPOS[grupo]]
  return (
    <header className="flex h-12 items-center gap-2 border-b border-(--color-line) px-3">
      <span
        className={cn('grid size-7 shrink-0 place-content-center rounded-(--radius-md)', tinte)}
      >
        <Icono aria-hidden className="size-4" />
      </span>
      <h3
        id={`grupo-${grupo}`}
        className="flex min-w-0 items-center gap-2 text-(length:--text-sm) font-semibold text-(--color-ink)"
      >
        <span title={titulo} className="truncate">
          {titulo}
        </span>{' '}
        {cantidad ? (
          <span
            className={cn(
              'inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-(length:--text-xs) tabular-nums',
              tinte,
            )}
          >
            {cantidad}
          </span>
        ) : null}
      </h3>
      {verTodos ? (
        <Link
          href={verTodos as Route}
          prefetch={false}
          aria-label={`Ver todos: ${titulo}`}
          className="ml-auto inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-(--radius-input) text-(length:--text-sm) text-(--color-primario-ink) underline-offset-2 outline-none hover:underline focus-visible:shadow-(--shadow-focus) md:min-h-8"
        >
          Ver todos
          <ChevronRightIcon aria-hidden className="size-4" />
        </Link>
      ) : null}
    </header>
  )
}
