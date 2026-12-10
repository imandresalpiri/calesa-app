'use client'

import { ChevronDownIcon } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import { SUFIJO_DE_INACTIVO, type TipoDeLeadEnCatalogo } from '../../../entities/catalogos'
import type { FilaDeLead } from '../../../entities/listado'
import type { useCambiarTipo } from '../hooks/use-cambiar-tipo'

const RENGLON = 'min-h-11 md:min-h-8'

type Props = {
  lead: FilaDeLead
  tipos: readonly TipoDeLeadEnCatalogo[]
  cambio: ReturnType<typeof useCambiarTipo>
}

// «Cambiar tipo» al pie de la tarjeta: un menú con los tipos activos (el actual, aunque esté apagado, también se nombra) que guarda al elegir, con su
// «Deshacer» (`useCambiarTipo`). Sólo para quien tiene el lead en su cartera y `leads.editar`; quien lo dibuja decide.
export function CambiarTipo({ lead, tipos, cambio }: Props) {
  const opciones = tipos.filter((tipo) => tipo.activo || tipo.id === cambio.tipoId)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Cambiar tipo de ${lead.nombre}`}
        disabled={cambio.enCurso}
        className="inline-flex min-h-[44px] items-center gap-1 rounded-(--radius-md) px-2 text-(length:--text-xs) font-medium text-(--color-ink-soft) outline-none hover:bg-(--color-surface-3) hover:text-(--color-ink) focus-visible:shadow-(--shadow-focus) disabled:opacity-60 md:min-h-8"
      >
        Cambiar tipo
        <ChevronDownIcon aria-hidden className="size-3.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuRadioGroup
          value={cambio.tipoId}
          onValueChange={(valor: string) => {
            void cambio.cambiar(valor)
          }}
        >
          {opciones.map((tipo) => (
            <DropdownMenuRadioItem key={tipo.id} value={tipo.id} className={RENGLON}>
              {tipo.activo ? tipo.nombre : `${tipo.nombre} ${SUFIJO_DE_INACTIVO}`}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
