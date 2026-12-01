'use client'

import { cn } from 'cn'
import { useVistoDeLista } from '@/shared/ui/lista'

// La marca de «visto» de una tarjeta de lead, siempre dicha con texto o con un punto que el lector anuncia: un punto azul si aún no se abrió
// («Sin ver»), «Último visto» en un óvalo violeta, «Visto» apagado. Sin marca (`null`: «Vistos» apagado, sin leer aún) no dibuja nada. Las reglas de
// qué está visto son las de siempre (`ProveedorDeMarcasDeVisto`); acá sólo cómo se ve. `solo` parte la marca en sus dos lugares: el punto, junto al
// nombre, y el texto, debajo.
export function VistoDeLaTarjeta({ id, solo }: { id: string; solo: 'punto' | 'texto' }) {
  const marca = useVistoDeLista(id)
  if (marca === null || (marca === 'nuevo') !== (solo === 'punto')) {
    return null
  }
  if (marca === 'nuevo') {
    return (
      <span
        title="Sin ver"
        className="size-2 shrink-0 rounded-full bg-(--color-info)"
        data-visto-marca="nuevo"
      >
        <span className="sr-only">Sin ver</span>
      </span>
    )
  }
  return (
    <span
      data-visto-marca={marca}
      className={cn(
        'inline-flex h-5 shrink-0 items-center rounded-(--radius-pill) px-2 text-(length:--text-xs) font-medium whitespace-nowrap',
        marca === 'ultimo'
          ? 'bg-(--etiqueta-violeta-soft) text-(--etiqueta-violeta-ink)'
          : 'text-(--color-ink-soft)',
      )}
    >
      {marca === 'ultimo' ? 'Último visto' : 'Visto'}
    </span>
  )
}
