import 'server-only'
import { errorDePostgrest, ok } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import type { RepositorioVistaDeCompartir } from '../entities/repositorios'

// Por RPC: la base exige `empresa.ajustes.gestionar`, una de las tres vistas y la versión de la fila (`PT409` con quién y cuándo).
const guardar: RepositorioVistaDeCompartir['guardar'] = async (pedido) => {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('empresa_guardar_vista_de_compartir', {
    p_vista: pedido.vista,
    p_actualizado_en_esperado: pedido.actualizadoEnEsperado,
  })
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  return ok({ actualizadoEn: data })
}

export const vistaDeCompartirSupabase: RepositorioVistaDeCompartir = { guardar }
