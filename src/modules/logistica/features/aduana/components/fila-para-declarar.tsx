'use client'

import { cn } from 'cn'
import { CheckIcon } from 'lucide-react'
import { MiniaturaDeVehiculo } from '@/shared/ui/miniatura-de-vehiculo'
import { vinYLote, type VehiculoParaDeclarar } from '../../../entities/aduana/para-elegir'

type Props = {
  id: string
  vehiculo: VehiculoParaDeclarar
  marcada: boolean
  // La que recorre el teclado.
  activa: boolean
  // Por qué no se puede elegir (nulo = se puede).
  motivo: string | null
  alTocar: () => void
}

// Una opción de la lista: la casilla es sólo el dibujo de `aria-selected` (dentro de una opción no va otro control).
export function FilaParaDeclarar({ id, vehiculo, marcada, activa, motivo, alTocar }: Props) {
  const elegida = marcada || motivo === 'Ya está'
  const datos = vinYLote(vehiculo)
  return (
    // El teclado lo atiende la lista (`aria-activedescendant`).
    <li
      id={id}
      role="option"
      aria-selected={elegida}
      aria-disabled={motivo === null ? undefined : true}
      data-activa={activa || undefined}
      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-(--radius-sm) px-2 py-1.5 hover:bg-(--color-surface-2) aria-disabled:cursor-default aria-selected:bg-(--color-primario-soft) group-focus-visible/lista:data-activa:ring-2 group-focus-visible/lista:data-activa:ring-(--color-primario)"
      onClick={alTocar}
    >
      <span
        aria-hidden
        className={cn(
          'flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-(--color-line-strong)',
          elegida && 'border-(--color-primario) bg-(--color-primario) text-(--color-surface)',
          motivo !== null && 'opacity-50',
        )}
      >
        {elegida ? <CheckIcon className="size-3.5" /> : null}
      </span>
      <MiniaturaDeVehiculo ruta={vehiculo.portadaRuta} />
      <span className="grid min-w-0 flex-1 text-(length:--text-sm) [overflow-wrap:anywhere] text-(--color-ink-soft)">
        <span className="text-(length:--text-base) font-medium text-(--color-ink)">
          {vehiculo.titulo}
        </span>
        {datos ? <span>{datos}</span> : null}
        {vehiculo.fase ? <span>{vehiculo.fase}</span> : null}
        {motivo ? <span className="font-medium">{motivo}</span> : null}
      </span>
    </li>
  )
}
