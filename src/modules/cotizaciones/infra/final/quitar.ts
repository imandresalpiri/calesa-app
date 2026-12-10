import 'server-only'
import { z } from 'zod'
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import { causaDeQuitar, type FinalQuitada } from '../../entities/final/quitar'

// Quitar la final se escribe sólo por RPC (`cotizacion_quitar_final`): la base mira la clave, la cartera, el motivo y la versión, deshace lo que hizo marcarla y
// dice qué hizo. Lo que rechaza vuelve con su mensaje ya escrito para la persona (PT409, 42501, 22023); un dato de la pantalla, con su `causa`.

const NO_SE_LEYO = 'No pudimos leer la respuesta. Recarga para ver cómo quedó.'

const esquemaDeLaQuitada = z.object({
  restauradas: z.number().int().nonnegative(),
  no_restauradas: z.number().int().nonnegative(),
  comprobante_anulado: z
    .object({ id: z.guid(), serie: z.string().min(1), numero: z.number().int().positive() })
    .nullable(),
  lead_clase: z.string().nullable(),
  sin_anotacion: z.boolean(),
  actualizado_en: z.string().min(10),
})

export async function quitarFinalEnSupabase(
  cotizacionId: string,
  actualizadoEnEsperado: string,
  motivo: string,
): Promise<Resultado<FinalQuitada>> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('cotizacion_quitar_final', {
    p_cotizacion: cotizacionId,
    p_actualizado_en_esperado: actualizadoEnEsperado,
    p_motivo: motivo,
  })
  if (error) {
    const causa = causaDeQuitar(error)
    const base = errorDePostgrest(error)
    return { ok: false, error: causa === null ? base : { ...base, causa } }
  }
  const leido = esquemaDeLaQuitada.safeParse(data)
  if (!leido.success) {
    return fallo('inesperado', NO_SE_LEYO)
  }
  const q = leido.data
  return ok({
    restauradas: q.restauradas,
    noRestauradas: q.no_restauradas,
    comprobanteAnulado: q.comprobante_anulado,
    leadClase: q.lead_clase,
    sinAnotacion: q.sin_anotacion,
    actualizadoEn: q.actualizado_en,
  })
}
