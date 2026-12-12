import type { Route } from 'next'
import Link from 'next/link'
import { ChevronRightIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { RUTAS } from '@/shared/lib/rutas'
import type { Vehiculo } from '../../../entities/vehiculo'
import { vinOLote } from '../../../entities/vin-o-lote'
import { BadgeDeSituacion } from '../../listado/components/badge-de-situacion'
import { Miniatura } from '../../listado/components/miniatura'

type Props = {
  vehiculo: Pick<Vehiculo, 'id' | 'titulo' | 'vin' | 'lote' | 'portadaRuta' | 'situacion'>
  // El nombre de su origen; nulo = no se pudo leer (no se dibuja).
  origen: string | null
  // La fase del vehículo para su situación (nula = todavía sin fase); `situacion` nula = no se pudo leer y no se dibuja la insignia (decir «Sin fase» mentiría).
  situacion: { fase: { nombre: string; color: string } | null } | null
  // Las líneas que el proyecto suma debajo del VIN (cuándo llega el vehículo, cuándo vence el AP): texto, nada interactivo. Las dibuja `repuestos` y las compone `src/app`.
  children?: ReactNode
}

// El vehículo de un proyecto de repuestos, en su cabecera (`docs/UX.md` › «Repuestos: proyecto (estados propios)» › «Cabecera»): todo el bloque es el enlace a su ficha,
// con la miniatura de su portada (480 px; sin fotos, el marcador), el título, el VIN o el lote con el origen y las líneas del proyecto. Cada línea es una sola (elipsis y `title`):
// el bloque no cambia de alto con los datos. De servidor: no suma JS. El VIN se puede seleccionar aunque viva dentro del enlace.
export function VehiculoEnLaCabecera({ vehiculo, origen, situacion, children }: Props) {
  const identidad = vinOLote(vehiculo)
  const linea = [identidad, origen].filter((texto) => texto !== null && texto !== '').join(' · ')
  return (
    <Link
      href={`${RUTAS.vehiculos}/${vehiculo.id}` as Route}
      draggable={false}
      data-vehiculo-del-proyecto
      className="flex min-h-full min-w-0 flex-1 items-center gap-3 rounded-(--radius-md) p-3 outline-none hover:bg-(--color-surface-3) focus-visible:shadow-(--shadow-focus)"
    >
      <Miniatura ruta={vehiculo.portadaRuta} className="w-24" />
      <span className="grid min-w-0 flex-1 gap-0.5 text-(length:--text-sm) leading-5">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium" title={vehiculo.titulo}>
            {vehiculo.titulo}
          </span>
          {situacion === null ? null : (
            <BadgeDeSituacion situacion={vehiculo.situacion} fase={situacion.fase} />
          )}
        </span>
        {linea === '' ? null : (
          <span className="truncate text-(--color-ink-soft) tabular-nums select-text" title={linea}>
            {linea}
          </span>
        )}
        {children}
      </span>
      <ChevronRightIcon aria-hidden className="size-5 shrink-0 text-(--color-ink-faint)" />
    </Link>
  )
}
