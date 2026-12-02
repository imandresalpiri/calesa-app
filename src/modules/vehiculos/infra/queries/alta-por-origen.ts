import 'server-only'
import { errorDePostgrest, ok, type Resultado } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import {
  COLUMNAS_DEL_ALTA_DEL_ORIGEN,
  altaDelOrigenDesde,
  type AltaDelOrigen,
} from '../../entities/alta-por-origen'

// El alta de un origen para su pestaña «Alta»: el acomodo y el campo activo con sus versiones. Nulo si el origen no tiene su fila (no se ve o
// no existe: la fila nace con él).
export async function getAltaDelOrigen(origenId: string): Promise<Resultado<AltaDelOrigen | null>> {
  const supabase = await createClient()
  // Por la PK (`vehiculos_alta_por_origen_pkey`): una fila.
  const { data, error } = await supabase
    .from('vehiculos_alta_por_origen')
    .select(COLUMNAS_DEL_ALTA_DEL_ORIGEN)
    .eq('origen_id', origenId)
    .limit(1)
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  return ok(altaDelOrigenDesde(data[0]))
}
