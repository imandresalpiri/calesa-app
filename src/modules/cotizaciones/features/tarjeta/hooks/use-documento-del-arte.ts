'use client'

import { useEffect, useState } from 'react'
import {
  esquemaDelDocumentoParaCompartir,
  type ArteParaCompartir,
  type DocumentoDeArte,
  type TipoDeArte,
} from '@/modules/artes/client'
import { pedirElDocumentoDelArte } from '../../../areas/tarjeta/composicion-compartir.client'
import type { FuenteDeCompartir } from '../../../entities/tarjeta/compartir/fuente'

export type DocumentoPedido =
  | { estado: 'leyendo' }
  | { estado: 'listo'; documento: DocumentoDeArte }
  | { estado: 'error'; noEncontrado: boolean }

type Guardado = { clave: string; pedido: DocumentoPedido }

// Lo que hay del documento: en memoria, el fallo de este pedido o leyendo.
function pedidoDe(
  documento: DocumentoDeArte | undefined,
  ultimo: Guardado | null,
  clave: string | null,
): DocumentoPedido {
  if (documento !== undefined) return { estado: 'listo', documento }
  return ultimo !== null && ultimo.clave === clave ? ultimo.pedido : { estado: 'leyendo' }
}

// El documento de la plantilla de arte elegida en una vista (`plantillaId` nulo: ninguna). El de cada por defecto llega con lo de artes; el de
// otra se pide al elegirla y queda en memoria mientras vive el panel. Una que ya no se ve (404) vuelve a la tarjeta o al PDF de la cotización
// (`noEncontrado`: lo decide quien elige).
export function useDocumentoDelArte(
  fuente: FuenteDeCompartir,
  arte: ArteParaCompartir | null,
  { plantillaId, tipo }: { plantillaId: string | null; tipo: TipoDeArte },
) {
  const [leidos, setLeidos] = useState<ReadonlyMap<string, DocumentoDeArte>>(() => new Map())
  const [ultimo, setUltimo] = useState<Guardado | null>(null)
  const [intento, setIntento] = useState(0)
  const documento =
    plantillaId === null ? undefined : (arte?.documentos[plantillaId] ?? leidos.get(plantillaId))
  const elegida = arte !== null && plantillaId !== null
  const clave =
    elegida && documento === undefined ? `${plantillaId}:${tipo}:${String(intento)}` : null

  useEffect(() => {
    if (clave === null || plantillaId === null) return
    const control = new AbortController()
    void pedirElDocumentoDelArte(
      fuente,
      { plantillaId, tipo, esquema: esquemaDelDocumentoParaCompartir },
      control.signal,
    ).then((leido) => {
      if (control.signal.aborted) return
      if (leido.ok) {
        setLeidos((antes) => new Map(antes).set(plantillaId, leido.data.documento))
        return
      }
      const noEncontrado = leido.error.codigo === 'no_encontrado'
      setUltimo({ clave, pedido: { estado: 'error', noEncontrado } })
    })
    return () => {
      control.abort()
    }
  }, [fuente, plantillaId, tipo, clave])

  return {
    pedido: elegida ? pedidoDe(documento, ultimo, clave) : null,
    reintentar: () => {
      setIntento((n) => n + 1)
    },
  }
}
