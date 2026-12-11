'use client'

import { useEffect, useRef } from 'react'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { MiniaturaDeVehiculo } from '@/shared/ui/miniatura-de-vehiculo'
import type { VehiculoDeDeclaracion } from '../../../entities/aduana/declaracion'
import { vinYLote } from '../../../entities/aduana/para-elegir'
import { DondeViaja } from './donde-viaja'

type Props = {
  vehiculo: VehiculoDeDeclaracion
  // Se acaba de agregar: se resalta un momento y, si es el primero, se trae a la vista.
  nuevo: boolean
  traer: boolean
  // Nulo: no se puede quitar y no hay botón.
  alQuitar: (() => void) | null
  apagado: boolean
}

// Un vehículo de la declaración: su portada, cómo se reconoce (título, VIN y lote), en qué fase va, dónde viaja y si tiene su tributo. Sin ningún monto.
export function FilaDeLaDeclaracion({ vehiculo, nuevo, traer, alQuitar, apagado }: Props) {
  const fila = useRef<HTMLLIElement>(null)
  useEffect(() => {
    if (traer) {
      fila.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [traer])
  const datos = vinYLote(vehiculo)
  return (
    <li
      ref={fila}
      data-nuevo={nuevo || undefined}
      className="flex min-w-0 items-start gap-3 rounded-(--radius-card) border border-(--color-line) p-2 transition-colors data-nuevo:border-(--color-primario) data-nuevo:bg-(--color-primario-soft)"
    >
      <MiniaturaDeVehiculo ruta={vehiculo.portadaRuta} />
      <div className="grid min-w-0 flex-1 gap-0.5 text-(length:--text-sm) [overflow-wrap:anywhere] text-(--color-ink-soft)">
        <span className="text-(length:--text-base) font-medium text-(--color-ink)">
          {vehiculo.titulo}
        </span>
        {datos ? <span>{datos}</span> : null}
        {vehiculo.fase ? <span>{vehiculo.fase}</span> : null}
        <DondeViaja vehiculo={vehiculo} />
        <Badge variant={vehiculo.tributo ? 'secondary' : 'outline'}>
          {vehiculo.tributo ? 'Tiene el tributo' : 'Falta el tributo'}
        </Badge>
      </div>
      {alQuitar ? (
        <Button
          variant="ghost"
          className="h-11 shrink-0 md:h-9"
          disabled={apagado}
          aria-label={`Quitar ${vehiculo.titulo}`}
          onClick={alQuitar}
        >
          Quitar
        </Button>
      ) : null}
    </li>
  )
}
