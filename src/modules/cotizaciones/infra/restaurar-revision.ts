import 'server-only'
import { z } from 'zod'
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import { rechazoDeRestaurar, type RevisionRestaurada } from '../entities/restaurar-revision'

// Restaurar una revisión se escribe sólo por RPC (`cotizacion_restaurar_revision`): la base mira el permiso, la versión y que sea una preventa, y guarda por el
// mismo camino que «Guardar». Lo que es de la pantalla vuelve con su texto y su `causa`; lo demás (PT409, 42501), con el de la base.

const NO_SE_LEYO = 'No pudimos leer la respuesta. Recarga para ver cómo quedó.'

const esquema = z.object({
  sin_cambios: z.boolean(),
  parcial: z.boolean().optional(),
  cotizacion: z.object({ actualizado_en: z.string().min(10) }),
})

export async function restaurarRevisionEnSupabase(pedido: {
  cotizacionId: string
  revision: number
  actualizadoEnEsperado: string
  intento: string
}): Promise<Resultado<RevisionRestaurada>> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('cotizacion_restaurar_revision', {
    p_id: pedido.cotizacionId,
    p_revision: pedido.revision,
    p_actualizado_en_esperado: pedido.actualizadoEnEsperado,
    p_intento: pedido.intento,
  })
  if (error) {
    const rechazo = rechazoDeRestaurar(error)
    const base = errorDePostgrest(error)
    return { ok: false, error: rechazo === null ? base : { ...base, ...rechazo } }
  }
  const leida = esquema.safeParse(data)
  return leida.success
    ? ok({
        sinCambios: leida.data.sin_cambios,
        parcial: leida.data.parcial ?? false,
        actualizadoEn: leida.data.cotizacion.actualizado_en,
      })
    : fallo('inesperado', NO_SE_LEYO)
}
