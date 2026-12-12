import 'server-only'
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import { itemsResueltosDesde, type ItemsResueltosDelProyecto } from '../../entities/items/resuelta'

const NO_SE_LEYERON = 'No se pudieron cargar los ítems.'

// Los ítems de un proyecto para su página, resueltos en una llamada (`repuestos_items_del_proyecto`): las columnas de la hoja, la fase, los seis valores de catálogo y el transporte
// de cada ítem, más la versión y el vencimiento AP del proyecto y la llegada de su vehículo. Hasta 201 ítems por `repuestos_items_proyecto_id_idx`; lo demás, por clave. Nulo si el
// proyecto no existe, está eliminado o quien mira no tiene `repuestos.ver`: la página lo dice igual que `leerProyecto`.
export async function leerItemsResueltosDelProyecto(
  proyectoId: string,
): Promise<Resultado<ItemsResueltosDelProyecto | null>> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('repuestos_items_del_proyecto', {
    p_proyecto: proyectoId,
  })
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  if (data === null) {
    return ok(null)
  }
  const leidos = itemsResueltosDesde(data)
  return leidos === null ? fallo('inesperado', NO_SE_LEYERON) : ok(leidos)
}
