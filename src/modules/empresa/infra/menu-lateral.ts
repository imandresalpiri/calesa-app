import 'server-only'
import { errorDePostgrest, ok } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import type { RepositorioDelMenuLateral } from '../entities/repositorios'

// Los campos que la base nombra en `hint` al rechazar (22023): el modal dice el motivo junto a ese campo.
const CAMPOS = new Set(['logo', 'mostrar'])

// Por RPC: la base exige `empresa.ajustes.gestionar`, un logo que exista (con el candado de `logos_empresa`), uno de los tres «Mostrar» y la versión de
// la fila (`PT409` con quién y cuándo).
const guardar: RepositorioDelMenuLateral['guardar'] = async (pedido) => {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('empresa_guardar_menu_lateral', {
    // Nulo es el Principal: la RPC lo recibe como texto vacío o nulo.
    p_logo: pedido.logo ?? '',
    p_mostrar: pedido.mostrar,
    p_actualizado_en_esperado: pedido.actualizadoEnEsperado,
  })
  if (error) {
    const base = errorDePostgrest(error)
    return {
      ok: false,
      error: error.hint && CAMPOS.has(error.hint) ? { ...base, causa: error.hint } : base,
    }
  }
  return ok({ actualizadoEn: data })
}

export const menuLateralSupabase: RepositorioDelMenuLateral = { guardar }
