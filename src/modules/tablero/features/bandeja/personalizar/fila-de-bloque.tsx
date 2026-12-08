'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVerticalIcon } from 'lucide-react'
import { BotonesDeOrden } from '@/shared/ui/lista-de-catalogo/botones-de-orden'
import type { Direccion } from '@/shared/ui/lista-de-catalogo/tipos'
import { Opciones } from '@/shared/ui/opciones'
import { Switch } from '@/shared/ui/switch'
import type { BloqueElegido } from '../../../entities/disposicion-de-inicio'

const ANCHOS = [
  { valor: 'normal', etiqueta: 'Normal' },
  { valor: 'doble', etiqueta: 'Doble' },
] as const

type Props = {
  prefijo: string
  fila: BloqueElegido
  titulo: string
  primera: boolean
  ultima: boolean
  alCambiar: (cambio: Partial<Omit<BloqueElegido, 'clave'>>) => void
  alMover: (direccion: Direccion) => void
}

// Un bloque en el modal: se arrastra por su asa (sólo puntero; con el teclado, «Subir» y «Bajar»), se prende o apaga y se elige su ancho.
export function FilaDeBloque({
  prefijo,
  fila,
  titulo,
  primera,
  ultima,
  alCambiar,
  alMover,
}: Props) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({
    id: fila.clave,
  })
  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        ...(isDragging ? { position: 'relative', zIndex: 10 } : {}),
      }}
      className="min-w-0"
    >
      <div
        role="group"
        aria-label={titulo}
        className="grid grid-cols-[minmax(0,1fr)] gap-2 rounded-(--radius-control) border border-(--color-line) bg-(--color-surface) p-2"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            {...listeners}
            aria-hidden
            data-asa
            title="Arrastrar para ordenar"
            className="flex size-[44px] shrink-0 cursor-grab touch-none items-center justify-center text-(--color-ink-faint) md:size-8"
          >
            <GripVerticalIcon className="size-4" />
          </span>
          <span className="min-w-0 flex-1 basis-32">
            <span className="block text-(length:--text-base) break-words text-(--color-ink)">
              {titulo}
            </span>
            <span className="text-(length:--text-sm) text-(--color-ink-soft)">
              {fila.visible ? 'Visible' : 'Oculto'}
            </span>
          </span>
          <Switch
            aria-label={`Mostrar ${titulo}`}
            checked={fila.visible}
            onCheckedChange={(visible) => {
              alCambiar({ visible })
            }}
          />
          <BotonesDeOrden
            prefijo={prefijo}
            id={fila.clave}
            nombre={titulo}
            puedeSubir={!primera}
            puedeBajar={!ultima}
            alMover={alMover}
          />
        </div>
        <Opciones
          etiqueta="Ancho"
          opciones={ANCHOS}
          valor={fila.ancho}
          alCambiar={(ancho) => {
            alCambiar({ ancho })
          }}
        />
      </div>
    </li>
  )
}
