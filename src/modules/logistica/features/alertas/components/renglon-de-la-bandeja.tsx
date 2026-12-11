'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useId, useState, type ReactNode } from 'react'
import { cn } from 'cn'
import { Miniatura } from '@/modules/vehiculos/client'
import type { DetalleDeLaFila } from '../../../entities/alertas/fila'
import type { FilaDeLaBandeja } from '../../../entities/alertas/grupo-leido'
import { rutaDeLaUnidad } from '../../../entities/nucleo/enlaces'

type Props = {
  fila: FilaDeLaBandeja
  detalle: DetalleDeLaFila
  // Por qué no se pudo hacer la acción: ocupa el lugar del detalle (hasta dos líneas, sin cambiar el alto).
  problema?: string | null
  // El botón del grupo; sin permiso, nada.
  accion?: ReactNode
}

// Una fila de la bandeja del día, de alto fijo: la portada, el nombre del vehículo, qué pasa y a la derecha su botón. El enlace al vehículo se estira sobre la fila entera (`after`), así
// toda ella abre la unidad menos el botón, que va por encima. En un contenedor muy angosto (texto grande) el botón baja a su línea.
export function RenglonDeLaBandeja({ fila, detalle, problema, accion }: Props) {
  const idDelDetalle = useId()
  // La ruta de la portada que no cargó: otra portada se vuelve a intentar.
  const [portadaRota, setPortadaRota] = useState<string | null>(null)
  return (
    <li className="relative flex h-16 min-w-0 items-center gap-3 border-b border-(--color-line) px-3 last:border-b-0 hover:bg-(--color-surface-3) has-[a[data-unidad]:focus-visible]:shadow-[inset_0_0_0_2px_var(--color-primario-ink)] @max-[18rem]:h-auto @max-[18rem]:flex-wrap @max-[18rem]:py-2">
      <Miniatura
        ruta={fila.portada === portadaRota ? null : fila.portada}
        alt={fila.titulo}
        alFallar={() => {
          setPortadaRota(fila.portada)
        }}
        className="w-12 border border-(--color-line)"
      />
      <Link
        href={rutaDeLaUnidad(fila.vehiculoId) as Route}
        prefetch={false}
        data-unidad={fila.vehiculoId}
        aria-label={fila.nombre}
        aria-describedby={idDelDetalle}
        className="flex min-h-11 min-w-0 flex-1 flex-col justify-center gap-0.5 self-stretch outline-none after:absolute after:inset-0"
      >
        <span
          title={fila.nombre}
          className="relative z-1 truncate text-(length:--text-sm) font-medium text-(--color-ink)"
        >
          {fila.nombre}
        </span>
        <span
          id={idDelDetalle}
          title={problema ?? detalle.completo}
          role={problema ? 'alert' : undefined}
          className={cn(
            'relative z-1 text-(length:--text-xs)',
            problema
              ? 'line-clamp-2 leading-tight text-(--color-peligro-ink)'
              : 'truncate text-(--color-ink-soft)',
          )}
        >
          {problema ?? detalle.texto}
        </span>
      </Link>
      {accion ? (
        <div className="relative z-1 flex shrink-0 justify-end @max-[18rem]:w-full">{accion}</div>
      ) : null}
    </li>
  )
}
