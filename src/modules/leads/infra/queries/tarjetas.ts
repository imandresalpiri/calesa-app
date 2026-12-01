import 'server-only'
import { errorDePostgrest, ok } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import { datosDeTarjetaDesde } from '../../entities/tarjeta-de-lead'
import type { LectorDeTarjetas } from '../../entities/repositorios-del-listado'

// Lo que la tarjeta de un lead muestra y `leads_vista` no trae: las oportunidades abiertas de quien mira y el nombre del dueño, de los ids de la página
// que ya se leyó, en una sola llamada (`leads_de_la_pagina()`, hasta 100 ids; las oportunidades por `oportunidades_lead_abiertas_idx`, `limit 10` por
// lead). Nunca una por tarjeta. Los ids son los de la página: a lo sumo `MAXIMO_DE_PAGINA_DE_LEADS`.
export const getTarjetasDeLaPagina: LectorDeTarjetas = async (ids) => {
  if (ids.length === 0) {
    return ok(new Map())
  }
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('leads_de_la_pagina', { p_leads: [...ids] })
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  return ok(datosDeTarjetaDesde(data))
}
