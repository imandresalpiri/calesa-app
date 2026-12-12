import 'server-only'
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import { proveedoresDesde, type ProveedoresDeItems } from '../../entities/compras/proveedores'

const NO_SE_LEYERON = 'No se pudieron leer los proveedores.'

// El proveedor de hasta 200 ítems en una llamada (`repuestos_proveedores_de_items`: cada ítem por su clave y su última compra viva por `repuestos_compras_item_id_idx`). La base
// devuelve vacío sin `repuestos.costos.ver`. Sin ids no llama.
export async function leerProveedoresDeItems(
  ids: readonly string[],
): Promise<Resultado<ProveedoresDeItems>> {
  if (ids.length === 0) {
    return ok({})
  }
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('repuestos_proveedores_de_items', {
    p_items: [...ids],
  })
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  const leidos = proveedoresDesde(data)
  return leidos === null ? fallo('inesperado', NO_SE_LEYERON) : ok(leidos)
}
