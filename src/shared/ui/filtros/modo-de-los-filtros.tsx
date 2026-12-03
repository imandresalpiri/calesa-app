'use client'

import { useId } from 'react'
import { cn } from 'cn'
import type { ModoDeFiltros } from '@/shared/lib/filtros'
import { useFiltrosDelListado } from './contexto'

const OPCIONES: readonly { modo: ModoDeFiltros; etiqueta: string; ayuda: string }[] = [
  { modo: 'filtrar', etiqueta: 'Filtrar', ayuda: 'Solo se ven los que cumplen.' },
  { modo: 'ordenar', etiqueta: 'Ordenar', ayuda: 'Se ven todos: primero los que cumplen.' },
]

// «Filtrar | Ordenar», arriba del panel de un esquema `ordenable`: qué hacen los filtros con los que no cumplen. Las dos ayudas ocupan el mismo lugar (la que no
// toca, invisible): al cambiar de modo el panel no se mueve, con cualquier tamaño de texto.
export function ModoDeLosFiltros() {
  const { valores, cambiarModo } = useFiltrosDelListado()
  const ayuda = useId()
  const elegido: ModoDeFiltros = valores.modo ?? 'filtrar'
  return (
    <div className="grid gap-1.5">
      <div
        role="group"
        aria-label="Qué hacen los filtros"
        aria-describedby={ayuda}
        className="grid grid-cols-2 rounded-(--radius-md) border border-(--color-line) p-0.5"
      >
        {OPCIONES.map(({ modo, etiqueta }) => (
          <button
            key={modo}
            type="button"
            aria-pressed={elegido === modo}
            className={cn(
              'min-h-11 rounded-(--radius-sm) px-2.5 text-(length:--text-sm) font-medium outline-none focus-visible:shadow-(--shadow-focus) md:min-h-8',
              elegido === modo
                ? 'bg-primary text-primary-foreground'
                : 'text-(--color-ink-soft) hover:text-(--color-ink)',
            )}
            onClick={() => {
              if (elegido !== modo) cambiarModo(modo)
            }}
          >
            {etiqueta}
          </button>
        ))}
      </div>
      <div id={ayuda} className="grid text-(length:--text-xs) text-(--color-ink-soft)">
        {OPCIONES.map((opcion) => (
          <p
            key={opcion.modo}
            className={cn('[grid-area:1/1]', elegido !== opcion.modo && 'invisible')}
          >
            {opcion.ayuda}
          </p>
        ))}
      </div>
    </div>
  )
}
