'use client'

import { ok } from '@/shared/lib/errores'
import { useLecturaAlMontar, type LecturaAlMontar } from '@/shared/ui/use-lectura-al-montar'
import { leerLeadCreado } from '../../../composicion.client'
import type { LeadCreado } from '../../../entities/lead-creado'
import { fueTomado, leadCreadoEnMemoria } from './lead-creado-en-memoria'

// El lead de «Lead creado»: el que el alta acaba de guardar, sin leer nada; uno tomado del limbo o tras recargar, leído de la base (nulo
// si ya no se ve).
export function useLeadCreado(id: string): {
  lectura: LecturaAlMontar<LeadCreado | null>
  reintentar: () => void
} {
  const enMemoria = leadCreadoEnMemoria(id)
  const { lectura, reintentar } = useLecturaAlMontar(async () => {
    if (enMemoria) {
      return ok(enMemoria)
    }
    const leido = await leerLeadCreado(id)
    return leido.ok && leido.data && fueTomado(id) ? ok({ ...leido.data, adoptado: true }) : leido
  }, id)
  return { lectura: enMemoria ? { estado: 'leido', dato: enMemoria } : lectura, reintentar }
}
