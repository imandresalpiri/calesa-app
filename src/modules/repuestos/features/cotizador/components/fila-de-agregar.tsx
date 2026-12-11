'use client'

import { useState } from 'react'
import { Button } from '@/shared/ui/button'
import { CeldaPegada } from '@/shared/ui/lista'
import { TableCell, TableRow } from '@/shared/ui/table'
import type { BloqueDeCotizacion } from '../../../entities/cotizador/formula'
import type { ItemParaCotizar } from '../../../entities/cotizador/hoja-editable'

type Props = {
  bloque: BloqueDeCotizacion
  titulo: string
  items: readonly ItemParaCotizar[]
  columnas: number
  // Por qué no se puede agregar (el tope de líneas, guardando); nada si se puede.
  motivo: string | undefined
  alAgregar: (bloque: BloqueDeCotizacion, item?: ItemParaCotizar) => void
}

const SIN_ITEMS = 'No quedan ítems del proyecto sin cotizar.'

// «+ Agregar repuesto»: la última fila de cada bloque. Libre, o desde un ítem del proyecto que todavía no está en otra línea (la base rechaza un ítem repetido): el
// ítem se elige en la misma fila. El motivo de lo apagado va en la fila, en una línea (nada cambia de alto).
export function FilaDeAgregar({ bloque, titulo, items, columnas, motivo, alAgregar }: Props) {
  const [elegido, setElegido] = useState('')
  const item = items.find((i) => i.id === elegido) ?? items[0]
  const nombre = `agregar-item-${bloque}`
  const motivoDelItem = motivo ?? (items.length === 0 ? SIN_ITEMS : undefined)
  return (
    <TableRow className="group h-11 hover:bg-transparent">
      <CeldaPegada lado="nombre" className="border-r border-(--color-line)">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={motivo !== undefined}
          onClick={() => {
            alAgregar(bloque)
          }}
        >
          + Agregar repuesto
        </Button>
      </CeldaPegada>
      <TableCell colSpan={columnas - 1} className="py-1">
        <div className="flex min-w-0 items-center gap-2">
          <label htmlFor={nombre} className="sr-only">
            Ítem para {titulo}
          </label>
          <select
            id={nombre}
            value={item?.id ?? ''}
            disabled={motivoDelItem !== undefined}
            className="h-8 w-56 max-w-full shrink-0 rounded-lg border border-(--color-line-strong) bg-(--color-surface) px-2 text-(length:--text-sm) disabled:opacity-50"
            onChange={(evento) => {
              setElegido(evento.target.value)
            }}
          >
            {items.length === 0 ? <option value="">Sin ítems</option> : null}
            {items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.descripcion}
              </option>
            ))}
          </select>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={motivoDelItem !== undefined || !item}
            onClick={() => {
              if (item) alAgregar(bloque, item)
            }}
          >
            Agregar desde un ítem
          </Button>
          <span
            title={motivoDelItem}
            className="min-w-0 truncate text-(length:--text-sm) text-(--color-ink-soft)"
          >
            {motivoDelItem}
          </span>
        </div>
      </TableCell>
    </TableRow>
  )
}
