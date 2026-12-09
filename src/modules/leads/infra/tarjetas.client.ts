// Lo de la tarjeta de un lead de `/leads`, releído en el navegador tras mover su pista de etapas: la misma `leads_de_la_pagina()` que lee la
// página en el servidor (`infra/queries/tarjetas.ts`), con un solo id. Nunca una por tarjeta al dibujar: sólo tras una acción.
import { errorDePostgrest, ok } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/browser'
import type { LectorDeTarjetaDelLead } from '../entities/repositorios-del-listado'
import { datosDeTarjetaDesde } from '../entities/tarjeta-de-lead'

export const leerTarjetaDelLead: LectorDeTarjetaDelLead = async (id) => {
  const { data, error } = await createClient().rpc('leads_de_la_pagina', { p_leads: [id] })
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  return ok(datosDeTarjetaDesde(data).get(id) ?? null)
}
