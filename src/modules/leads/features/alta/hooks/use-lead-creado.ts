'use client'

import { ok } from '@/shared/lib/errores'
import { useLecturaAlMontar, type LecturaAlMontar } from '@/shared/ui/use-lectura-al-montar'
import { leerLeadCreado } from '../../../composicion.client'
import type { LeadCreado } from '../../../entities/lead-creado'
import { leadCreadoEnMemoria } from './lead-creado-en-memoria'

// El lead de «Lead creado»: el que el alta acaba de guardar, sin leer nada; tras recargar, leído de la base (nulo si ya no se ve).
export function useLeadCreado(id: string): {
  lectura: LecturaAlMontar<LeadCreado | null>
  reintentar: () => void
} {
  const enMemoria = leadCreadoEnMemoria(id)
  const { lectura, reintentar } = useLecturaAlMontar(
    () => (enMemoria ? Promise.resolve(ok(enMemoria)) : leerLeadCreado(id)),
    id,
  )
  return { lectura: enMemoria ? { estado: 'leido', dato: enMemoria } : lectura, reintentar }
}
