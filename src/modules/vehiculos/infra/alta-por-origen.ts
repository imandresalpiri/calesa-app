import 'server-only'
import { errorDePostgrest } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import type {
  EscritorDelAltaPorOrigen,
  FalloDelAlta,
  ParteDelAlta,
} from '../entities/alta-por-origen'

// El `hint` con que la base nombra la parte que rechazó.
const CAMPO_DEL_HINT: Record<string, ParteDelAlta> = {
  acomodo: 'acomodo',
  campo: 'campoActivo',
  enlaces: 'enlacesPorAlta',
}

function fallo(error: {
  code?: string | null
  message: string
  hint?: string | null
}): FalloDelAlta {
  const campo = error.hint ? CAMPO_DEL_HINT[error.hint] : undefined
  return { ok: false, error: errorDePostgrest(error), ...(campo ? { campo } : {}) }
}

export const altaPorOrigenSupabase: EscritorDelAltaPorOrigen = {
  guardarAcomodo: async ({ origenId, acomodo, actualizadoEnEsperado }) => {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('vehiculo_alta_acomodo_guardar', {
      p_origen: origenId,
      // Nulo: vuelve el de fábrica.
      p_acomodo: acomodo,
      p_actualizado_en_esperado: actualizadoEnEsperado,
    })
    return error ? fallo(error) : { ok: true as const, data: { actualizadoEn: data } }
  },
  guardarCampoActivo: async ({ origenId, campoActivo, actualizadoEnEsperado }) => {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('vehiculo_alta_campo_activo_guardar', {
      p_origen: origenId,
      // En blanco es nulo para la base (el de fábrica): el tipo generado no admite `null`.
      p_campo: campoActivo ?? '',
      p_actualizado_en_esperado: actualizadoEnEsperado,
    })
    return error ? fallo(error) : { ok: true as const, data: { actualizadoEn: data } }
  },
  guardarEnlacesPorAlta: async ({ origenId, enlacesPorAlta, actualizadoEnEsperado }) => {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('vehiculo_alta_enlaces_guardar', {
      p_origen: origenId,
      p_enlaces: enlacesPorAlta,
      p_actualizado_en_esperado: actualizadoEnEsperado,
    })
    return error ? fallo(error) : { ok: true as const, data: { actualizadoEn: data } }
  },
}
