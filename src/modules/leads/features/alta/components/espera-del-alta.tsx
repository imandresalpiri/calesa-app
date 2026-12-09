'use client'

import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { EnElMarco } from './modal-de-tarjetas'

type Props = {
  // La lectura falló: lo dice y ofrece «Reintentar», sin cerrar el modal.
  fallo?: boolean
  alReintentar?: () => void
  // Lo que se dice si falló y el nombre del esqueleto: «Editar lead» abierto desde la lista lee el lead, no sólo el formulario.
  motivo?: string
  cargando?: string
}

// El cuerpo del modal de un lead («Nuevo lead», «Editar lead») mientras lee lo que necesita o si no pudo: la forma del formulario y, si falla,
// el motivo y «Reintentar» (sin `alReintentar` no hay nada que reintentar). También es lo que se ve mientras llega el código del formulario. Se
// dibuja en el cuerpo del único modal (`modal-de-tarjetas.tsx`), así que cuando llega el formulario el modal no se vuelve a montar ni a animar.
// No guarda nada tipeado (todavía no hay formulario): cerrarlo no pregunta.
export function EsperaDelAlta({
  fallo = false,
  alReintentar,
  motivo = 'No se pudo cargar el formulario.',
  cargando = 'Cargando el formulario',
}: Props) {
  return (
    <EnElMarco donde="cuerpo">
      {fallo ? (
        <div role="alert" className="grid gap-3">
          <p className="text-(length:--text-sm) text-(--color-ink)">{motivo}</p>
          {alReintentar ? (
            <Button
              type="button"
              variant="outline"
              onClick={alReintentar}
              className="min-h-11 w-fit md:min-h-9"
            >
              Reintentar
            </Button>
          ) : null}
        </div>
      ) : (
        <div aria-busy="true" aria-label={cargando} className="grid gap-3">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      )}
    </EnElMarco>
  )
}
