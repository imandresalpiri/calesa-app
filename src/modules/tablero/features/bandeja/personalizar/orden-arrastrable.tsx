'use client'

import {
  closestCenter,
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type Modifier,
} from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useId, type ReactNode } from 'react'

// Se mueven sólo de arriba abajo (sin `@dnd-kit/modifiers`).
const soloVertical: Modifier = ({ transform }) => ({ ...transform, x: 0 })

const INSTRUCCIONES = 'Para cambiar el orden con el teclado, usa «Subir» y «Bajar».'

function anuncios(nombre: (id: string | number) => string): Announcements {
  const cancelado = (id: string | number) => `Se canceló: ${nombre(id)} volvió a su lugar.`
  return {
    onDragStart: ({ active }) => `Tomaste ${nombre(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over === null ? undefined : `${nombre(active.id)} está sobre ${nombre(over.id)}.`,
    onDragEnd: ({ active, over }) =>
      over === null || over.id === active.id
        ? cancelado(active.id)
        : `Soltaste ${nombre(active.id)} en el lugar de ${nombre(over.id)}.`,
    onDragCancel: ({ active }) => cancelado(active.id),
  }
}

type Props = {
  claves: readonly string[]
  tituloDe: (clave: string) => string
  // Soltar un bloque sobre otro lo lleva a su lugar.
  alSoltar: (clave: string, sobre: string) => void
  children: ReactNode
}

// El orden de los bloques arrastrando (puntero y táctil, pasados 4 px).
export function OrdenArrastrable({ claves, tituloDe, alSoltar, children }: Props) {
  const id = useId()
  const sensores = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  function alTerminar({ active, over }: DragEndEvent) {
    if (over !== null && active.id !== over.id) {
      alSoltar(String(active.id), String(over.id))
    }
  }

  return (
    <DndContext
      id={id}
      sensors={sensores}
      collisionDetection={closestCenter}
      modifiers={[soloVertical]}
      onDragEnd={alTerminar}
      accessibility={{
        screenReaderInstructions: { draggable: INSTRUCCIONES },
        announcements: anuncios((clave) => `«${tituloDe(String(clave))}»`),
      }}
    >
      <SortableContext items={[...claves]} strategy={verticalListSortingStrategy}>
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">{children}</ul>
      </SortableContext>
    </DndContext>
  )
}
