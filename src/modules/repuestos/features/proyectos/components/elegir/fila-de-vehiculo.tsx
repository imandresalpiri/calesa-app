'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { MiniaturaDeVehiculo } from '@/shared/ui/miniatura-de-vehiculo'
import {
  datosDelVehiculo,
  yaTieneProyecto,
  type ProyectoDelVehiculo,
  type VehiculoElegible,
} from '../../../../entities/proyectos/elegibles'
import { rutaDelProyecto } from '../../../../entities/proyectos/rutas'

export type NombreDelOrigen = (origenId: string) => string | null

export function DatosDeVehiculo({
  vehiculo,
  nombreDelOrigen,
}: {
  vehiculo: VehiculoElegible
  nombreDelOrigen: NombreDelOrigen
}) {
  return (
    <>
      <span className="block break-words">
        {datosDelVehiculo(vehiculo, nombreDelOrigen(vehiculo.origenId))}
      </span>
      {vehiculo.cliente ? (
        <span className="block break-words">Cliente: {vehiculo.cliente}</span>
      ) : null}
    </>
  )
}

export function FilaDeVehiculo({
  vehiculo,
  proyecto,
  nombreDelOrigen,
}: {
  vehiculo: VehiculoElegible
  proyecto: ProyectoDelVehiculo | null
  nombreDelOrigen: NombreDelOrigen
}) {
  return (
    <span className="flex min-w-0 items-start gap-3">
      <MiniaturaDeVehiculo ruta={vehiculo.portadaRuta} />
      <span className="min-w-0 flex-1 text-(length:--text-xs) text-(--color-ink-soft)">
        <span className="block text-(length:--text-sm) font-medium break-words text-(--color-ink)">
          {vehiculo.titulo}
        </span>
        <DatosDeVehiculo vehiculo={vehiculo} nombreDelOrigen={nombreDelOrigen} />
        {proyecto ? (
          <span className="block font-medium text-(--color-aviso-ink)">
            {yaTieneProyecto(proyecto)}
          </span>
        ) : null}
      </span>
    </span>
  )
}

export function EnlaceAlProyecto({ proyecto }: { proyecto: ProyectoDelVehiculo }) {
  return (
    <Link
      href={rutaDelProyecto(proyecto.id) as Route}
      className="inline-flex min-h-11 items-center px-2 text-(length:--text-sm) text-(--color-primario-ink) underline md:min-h-9"
    >
      Ver el proyecto N.º {proyecto.numero}
    </Link>
  )
}
