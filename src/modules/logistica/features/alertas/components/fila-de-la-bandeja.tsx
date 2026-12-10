'use client'

import type { AccionDeLaFila } from '../accion-de-la-fila'
import type { DetalleDeLaFila } from '../../../entities/alertas/fila'
import type { FilaDeLaBandeja } from '../../../entities/alertas/grupo-leido'
import { URGENCIA_DE_LOS_GRUPOS } from '../../../entities/alertas/grupos'
import { BotonDeLaFila } from './boton-de-la-fila'
import { FilaSinResolver } from './fila-sin-resolver'
import { RenglonDeLaBandeja } from './renglon-de-la-bandeja'

type Props = {
  fila: FilaDeLaBandeja
  // Qué pasa, ya armado en el servidor con la zona de la empresa.
  detalle: DetalleDeLaFila
  // La acción del grupo, si quien mira la puede hacer; sin ella la fila sólo abre la unidad.
  accion: AccionDeLaFila | null
}

// Una fila de la bandeja del día según lo que ofrece: un enlace a donde se hace, o resolver una subasta aquí mismo.
export function FilaDeLaBandeja({ fila, detalle, accion }: Props) {
  if (accion?.tipo === 'resolver') {
    return <FilaSinResolver fila={fila} detalle={detalle} accion={accion} />
  }
  return (
    <RenglonDeLaBandeja
      fila={fila}
      detalle={detalle}
      accion={
        accion ? (
          <BotonDeLaFila
            texto={accion.texto}
            href={accion.href}
            nombre={fila.nombre}
            principal={URGENCIA_DE_LOS_GRUPOS[fila.grupo] === 'alta'}
          />
        ) : null
      }
    />
  )
}
