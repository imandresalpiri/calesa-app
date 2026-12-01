'use client'

import { useMemo } from 'react'
import {
  aplicarElAcomodo,
  type ControlColocado,
  type ModeloDelAcomodo,
} from '@/shared/lib/acomodo/modelo'
import { RejillaDelAlta } from '@/shared/ui/acomodo/rejilla-del-alta'
import { Skeleton } from '@/shared/ui/skeleton'
import { TRAER_DE_LA_SUBASTA, type CampoDelAlta } from '../../../entities/modelo-del-alta'

// La forma de un control mientras se lee el acomodo: la etiqueta (una línea de `--text-sm`, `leading-none`) y la caja (`h-11 md:h-9`), con la
// misma separación que `<Campo>`. La del bloque de la subasta: la etiqueta, lo pegado (tres renglones), la ayuda y «Traer datos»; apagada, su
// aviso.
function EsqueletoDeControl({
  control,
  apibara,
}: {
  control: ControlColocado<CampoDelAlta>
  apibara: boolean
}) {
  if (control.clave === TRAER_DE_LA_SUBASTA) {
    return apibara ? (
      <div className="grid gap-3">
        <div className="grid gap-1.5">
          <Skeleton className="h-(--text-sm) w-32" />
          <Skeleton className="h-[4.75rem] w-full" />
          <Skeleton className="h-5 w-40" />
        </div>
        <Skeleton className="h-11 w-28 md:h-8" />
      </div>
    ) : (
      <Skeleton className="h-14 w-full" />
    )
  }
  return (
    <div className="grid gap-1.5">
      <Skeleton className="h-(--text-sm) w-24" />
      <Skeleton className="h-11 w-full md:h-9" />
    </div>
  )
}

type Props = {
  modelo: ModeloDelAcomodo<CampoDelAlta>
  apibara: boolean
}

// El alta de vehículo mientras lee el acomodo de su origen: las tarjetas de fábrica en su lugar, con sus títulos y la forma de cada control.
// Mide lo mismo que el formulario de fábrica (`ui.md` › «Sin saltos de interfaz»): un origen que no cambió el acomodo no salta al llegar.
export function EsqueletoDelAlta({ modelo, apibara }: Props) {
  const tarjetas = useMemo(() => aplicarElAcomodo({ estado: 'fabrica' }, modelo), [modelo])
  return (
    <div
      aria-busy="true"
      aria-label="Cargando el formulario"
      data-esqueleto-del-alta=""
      className="@container/alta grid min-w-0"
    >
      <RejillaDelAlta
        tarjetas={tarjetas}
        dibujarControl={(control) => <EsqueletoDeControl control={control} apibara={apibara} />}
      />
    </div>
  )
}
