import 'server-only'
import { errorDePostgrest, fallo, ok } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import { fichaPorTrabajoDesde } from '../../entities/ficha-por-trabajo'
import type { LectorDeFichaPorTrabajo } from '../../entities/repositorios'

// La ficha del cliente por trabajo en un viaje, con la sesión de quien mira: la base comprueba la clave y la razón (un vehículo en logística o un
// proyecto de repuestos abierto) en cada llamada. Nulo = sin razón; no distingue «no existe» de «no puedes».
export const getFichaPorTrabajo: LectorDeFichaPorTrabajo = async (id) => {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('lead_ficha_por_trabajo', { p_lead: id })
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  if (data === null) {
    return ok(null)
  }
  const ficha = fichaPorTrabajoDesde(data)
  return ficha === null ? fallo('inesperado', 'No pudimos leer la ficha del cliente.') : ok(ficha)
}
