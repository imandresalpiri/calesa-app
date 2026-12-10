import 'server-only'
import { errorDePostgrest, ok } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import { causaDeMarcar } from '../../entities/final/marcar'
import type { RepositorioDeFinal } from '../../entities/final/repositorio'
import { leerEfectosDeLaFinal } from './efectos'
import { quitarFinalEnSupabase } from './quitar'

// Marcar final se escribe sólo por RPC (`cotizacion_marcar_final`, 4.25-1): lo que la base rechaza vuelve como error con el mensaje ya escrito para la persona
// (el 23505 del índice, sin texto legible, queda con el genérico y lo traduce la pantalla). El lead y el vehículo que completa viajan sólo si llegan; un dato que
// falta o que ya tiene vuelve con su `causa`.
export const finalSupabase: RepositorioDeFinal = {
  // Los efectos (sólo lectura), en `efectos.ts`.
  efectos: leerEfectosDeLaFinal,
  marcar: async (cotizacionId, completar = {}) => {
    const supabase = await createClient()
    const { error } = await supabase.rpc('cotizacion_marcar_final', {
      p_cotizacion: cotizacionId,
      ...(completar.leadId === undefined ? {} : { p_lead: completar.leadId }),
      ...(completar.vehiculoId === undefined ? {} : { p_vehiculo: completar.vehiculoId }),
    })
    if (error) {
      const causa = causaDeMarcar(error)
      const base = errorDePostgrest(error)
      return { ok: false, error: causa === null ? base : { ...base, causa } }
    }
    return ok(null)
  },
  // Quitar la final, en `quitar.ts`.
  quitar: quitarFinalEnSupabase,
}
