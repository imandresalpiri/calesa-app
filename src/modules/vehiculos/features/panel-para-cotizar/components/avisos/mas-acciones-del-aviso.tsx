'use client'

import { MoreHorizontalIcon } from 'lucide-react'
import type { Route } from 'next'
import Link from 'next/link'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import { ETIQUETA_DE_LA_ACCION, type AccionDirecta } from '../../../../entities/avisos-del-vehiculo'
import type { HacerDelAviso } from './accion-del-aviso'

type Props = {
  // Qué aviso es («Subasta cerrada»): el nombre del botón.
  aviso: string
  acciones: readonly AccionDirecta[]
  hacer: HacerDelAviso
  sinRed: string | null
  enviando: boolean
}

const RENGLON = 'min-h-11 md:min-h-8'

// El «⋯» de un renglón del modal de los avisos: las acciones que no son la principal. Sin red, apagado y descrito por su motivo.
export function MasAccionesDelAviso({ aviso, acciones, hacer, sinRed, enviando }: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Más acciones: ${aviso}`}
        disabled={sinRed !== null}
        aria-describedby={sinRed ?? undefined}
        className="flex size-[44px] shrink-0 items-center justify-center rounded-(--radius-md) outline-none hover:bg-(--color-surface-3) focus-visible:shadow-(--shadow-focus) disabled:opacity-50 md:size-8"
      >
        <MoreHorizontalIcon aria-hidden className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 max-w-(--available-width)">
        {acciones.map((accion) =>
          accion === 'la_ganamos' && hacer.laGanamos !== null ? (
            <DropdownMenuItem
              key={accion}
              className={RENGLON}
              render={<Link href={hacer.laGanamos as Route} />}
            >
              {ETIQUETA_DE_LA_ACCION[accion]}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              key={accion}
              className={RENGLON}
              disabled={accion === 'la_ganamos' || (accion === 'no_la_ganamos' && enviando)}
              onClick={accion === 'no_la_ganamos' ? hacer.noLaGanamos : hacer.elegirOtro}
            >
              {ETIQUETA_DE_LA_ACCION[accion]}
            </DropdownMenuItem>
          ),
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
