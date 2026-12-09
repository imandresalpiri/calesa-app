'use client'

import { useEffect, useState } from 'react'
import { leerOportunidadesDelBloque } from '../../../composicion.client'
import type { PaginaDeOportunidadesDelLead } from '../../../entities/repositorios-de-oportunidades'

export type LecturaDelBloque =
  { tipo: 'leyendo' } | { tipo: 'error' } | { tipo: 'leida'; pagina: PaginaDeOportunidadesDelLead }

// Las oportunidades del lead para el modal de sus embudos: la misma primera página que lee la ficha, leída una vez al abrir (cerrado, no lee). Un
// fallo (o no tener red) es un estado, con «Reintentar».
export function useLecturaDelBloque(leadId: string, abierto: boolean) {
  const [lectura, setLectura] = useState<LecturaDelBloque>({ tipo: 'leyendo' })
  const [intento, setIntento] = useState(0)
  const pendiente = lectura.tipo === 'leyendo'
  useEffect(() => {
    if (!abierto || !pendiente) {
      return
    }
    let vigente = true
    void leerOportunidadesDelBloque(leadId)
      .catch(() => null)
      .then((leida) => {
        if (vigente) {
          setLectura(leida?.ok ? { tipo: 'leida', pagina: leida.data } : { tipo: 'error' })
        }
      })
    return () => {
      vigente = false
    }
  }, [leadId, abierto, pendiente, intento])
  return {
    lectura,
    reintentar: () => {
      setLectura({ tipo: 'leyendo' })
      setIntento((n) => n + 1)
    },
  }
}
