'use client'

import type { DocumentoDeLaUnidad, TipoDeDocumento } from '../../../entities/documentos/documento'
import { AccionesDelDocumento } from './acciones-del-documento'
import type { ContextoDeLaFila } from './contexto-de-la-fila'

type Props = {
  documento: DocumentoDeLaUnidad
  tipo: TipoDeDocumento | null
  contexto: ContextoDeLaFila
  rechazarAlAbrir: boolean
}

// El pie de la vista previa, sólo mientras hay algo que revisar: «Aprobar» y «Rechazar» (el motivo se escribe en la misma línea de los botones). Desde `sm` reserva el renglón de ayuda del motivo.
export function PieDeLaVistaPrevia({ documento, tipo, contexto, rechazarAlAbrir }: Props) {
  return (
    <div className="grid w-full content-start sm:min-h-[3.75rem]" data-pie-de-la-vista-previa>
      <AccionesDelDocumento
        documento={documento}
        tipo={tipo}
        contexto={contexto}
        enLinea
        rechazarAlAbrir={rechazarAlAbrir}
      />
    </div>
  )
}
