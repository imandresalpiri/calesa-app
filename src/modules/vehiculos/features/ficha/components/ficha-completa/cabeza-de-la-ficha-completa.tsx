'use client'

import type { ReactNode } from 'react'
import type { OrigenResumen } from '@/modules/origenes/client'
import type { Vehiculo } from '../../../../entities/vehiculo'
import { BadgeDeSituacion } from '../../../listado/components/badge-de-situacion'
import { GaleriaDeLaFichaCompleta } from './galeria-de-la-ficha-completa'

type Props = {
  vehiculo: Vehiculo
  origen: OrigenResumen
  fase: { nombre: string; color: string } | null
  // Los datos clave (o su esqueleto).
  children: ReactNode
}

// Arriba de la ficha completa: las fotos y, al lado desde 42 rem de ancho, el número, el origen, la situación y los datos clave. El título ya está
// quieto en la cabecera del modal. La consulta de contenedor va en la rejilla, hija del contenedor.
export function CabezaDeLaFichaCompleta({ vehiculo, origen, fase, children }: Props) {
  return (
    <div className="grid min-w-0 items-start gap-4 @2xl/ficha-completa:grid-cols-2">
      <GaleriaDeLaFichaCompleta vehiculo={vehiculo} />
      <div className="grid min-w-0 content-start gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-(length:--text-sm) text-(--color-ink-soft)">
          <span className="tabular-nums">#{vehiculo.numero}</span>
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: origen.color }}
            />
            {origen.nombre}
          </span>
          <BadgeDeSituacion situacion={vehiculo.situacion} fase={fase} />
        </div>
        {children}
      </div>
    </div>
  )
}
