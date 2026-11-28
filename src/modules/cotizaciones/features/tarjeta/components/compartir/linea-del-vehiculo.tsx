'use client'

import { useState } from 'react'
import { ActualizarDatosEnElLugar, type EntradaDelRefresco } from '@/modules/vehiculos/client'
import { textoDeLaActualizacion } from '../../../../entities/tarjeta/compartir/actualizacion-del-vehiculo'
import type { SituacionParaCompartir } from '../../../../entities/tarjeta/compartir/datos-para-compartir'
import { MOTIVO_SIN_RED } from '../../../../entities/tarjeta/compartir/motivos-del-boton'

type Props = {
  actualizacion: SituacionParaCompartir['actualizacion'] | null
  // Con qué se actualizan en el lugar; nulo si no se ofrece o si el aviso de la subasta ya lo ofrece (un solo botón a la vista).
  paraActualizar: EntradaDelRefresco | null
  zona: string
  enLinea: boolean
  alActualizar: () => void
}

// La línea del vehículo, debajo del área: cuándo se actualizaron sus datos («Actualizado hace 5 minutos», «Datos del 11 oct 2026») y, con
// apibara encendida en un origen de subasta, «Actualizar datos del vehículo» en el lugar. Su alto queda reservado aunque no haya vehículo.
export function LineaDelVehiculo({
  actualizacion,
  paraActualizar,
  zona,
  enLinea,
  alActualizar,
}: Props) {
  // La hora con que se dice «hace N minutos»: la de la última lectura (el panel es del navegador, no hay hidratación que desparejar).
  const [ahora] = useState(() => new Date())
  return (
    <div className="flex min-h-11 min-w-0 flex-wrap items-center gap-2 md:min-h-8">
      {actualizacion === null ? null : (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">
          {textoDeLaActualizacion({ ...actualizacion, ahora, zona })}
        </p>
      )}
      {paraActualizar === null ? null : (
        <ActualizarDatosEnElLugar
          datos={paraActualizar}
          motivo={enLinea ? null : MOTIVO_SIN_RED}
          alActualizar={alActualizar}
        />
      )}
    </div>
  )
}
