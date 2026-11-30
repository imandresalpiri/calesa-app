'use client'

import { ImagesIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/shared/ui/button'
import { textoDeLaActualizacion } from '../../../../entities/tarjeta/compartir/actualizacion-del-vehiculo'
import type { SituacionParaCompartir } from '../../../../entities/tarjeta/compartir/datos-para-compartir'

type Props = {
  actualizacion: SituacionParaCompartir['actualizacion'] | null
  zona: string
  // «Fotos (N)»: va a la vista de las fotos del vehículo. Nulo si no se ofrece (el vehículo no tiene fotos o ya se están viendo); `cuantas` nulo mientras se leen.
  fotos?: { cuantas: number | null; alVer: () => void } | null
}

// La línea del vehículo, debajo del área: cuándo se actualizaron sus datos («Actualizado hace 5 minutos», «Datos del 11 oct 2026»). Su alto
// queda reservado aunque no haya vehículo. A la derecha, «Fotos (N)» lleva a las fotos del vehículo (no abre el visor: un modal no abre otro). «Actualizar datos del vehículo» es el ícono junto al botón de compartir.
export function LineaDelVehiculo({ actualizacion, zona, fotos = null }: Props) {
  // La hora con que se dice «hace N minutos»: la de la última lectura (el panel es del navegador, no hay hidratación que desparejar).
  const [ahora] = useState(() => new Date())
  return (
    <div className="flex min-h-11 min-w-0 flex-wrap items-center gap-2 md:min-h-8">
      {actualizacion === null ? null : (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">
          {textoDeLaActualizacion({ ...actualizacion, ahora, zona })}
        </p>
      )}
      {fotos === null ? null : (
        <Button
          type="button"
          variant="outline"
          data-ver-las-fotos=""
          className="ml-auto min-h-11 md:min-h-8"
          onClick={fotos.alVer}
        >
          <ImagesIcon aria-hidden data-icon="inline-start" />
          {fotos.cuantas === null ? 'Fotos' : `Fotos (${String(fotos.cuantas)})`}
        </Button>
      )}
    </div>
  )
}
