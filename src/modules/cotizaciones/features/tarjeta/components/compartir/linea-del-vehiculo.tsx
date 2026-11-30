'use client'

import { useState } from 'react'
import { textoDeLaActualizacion } from '../../../../entities/tarjeta/compartir/actualizacion-del-vehiculo'
import type { SituacionParaCompartir } from '../../../../entities/tarjeta/compartir/datos-para-compartir'

type Props = {
  actualizacion: SituacionParaCompartir['actualizacion'] | null
  zona: string
}

// La línea del vehículo, debajo del área: cuándo se actualizaron sus datos («Actualizado hace 5 minutos», «Datos del 11 oct 2026»). Su alto
// queda reservado aunque no haya vehículo. «Actualizar datos del vehículo» es el ícono junto al botón de compartir.
export function LineaDelVehiculo({ actualizacion, zona }: Props) {
  // La hora con que se dice «hace N minutos»: la de la última lectura (el panel es del navegador, no hay hidratación que desparejar).
  const [ahora] = useState(() => new Date())
  return (
    <div className="flex min-h-11 min-w-0 flex-wrap items-center gap-2 md:min-h-8">
      {actualizacion === null ? null : (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">
          {textoDeLaActualizacion({ ...actualizacion, ahora, zona })}
        </p>
      )}
    </div>
  )
}
