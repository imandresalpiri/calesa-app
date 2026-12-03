import 'server-only'
import { cache } from 'react'
import {
  errorDePostgrest,
  fallo,
  MENSAJE_INESPERADO,
  ok,
  type Resultado,
} from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import { COLUMNAS_DEL_FLUJO_DEL_PROYECTO, type FlujoDeRepuestos } from '../../entities/nucleo/flujo'
import { leerProyectoDeLaCadena } from '../../entities/flujo/cadena'
import {
  flujoDeUnProyectoDesde,
  flujosVisiblesDesde,
} from '../../entities/flujo/flujo-del-proyecto'

// Los flujos de repuestos que se ofrecen (la Cadena y los números del Modo Live): el de cada origen que usa repuestos o conserva proyectos abiertos, y el de «Sin vehículo» al final. Con `repuestos.ver`;
// sin él, ninguno. Una lectura por request; el tope (201) y los índices son de `repuestos_flujos_visibles()`.
export const leerFlujosDeRepuestosVisibles = cache(
  async (): Promise<Resultado<FlujoDeRepuestos[]>> => {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('repuestos_flujos_visibles')
    if (error) return { ok: false, error: errorDePostgrest(error) }
    const flujos = flujosVisiblesDesde(data)
    return flujos === null ? fallo('inesperado', MENSAJE_INESPERADO) : ok(flujos)
  },
)

// El flujo del proyecto de `?proyecto=` (por `repuestos_proyectos_pkey`), con la sesión de quien mira. Nulo si no hay, no es un id, no existe o no se ve: la Cadena sigue con la de `?origen=`.
export async function leerFlujoDeUnProyecto(
  proyecto: string | null | undefined,
): Promise<Resultado<FlujoDeRepuestos | null>> {
  const id = leerProyectoDeLaCadena(proyecto)
  if (id === null) return ok(null)
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('repuestos_proyectos')
    .select(COLUMNAS_DEL_FLUJO_DEL_PROYECTO)
    .eq('id', id)
    .maybeSingle()
  if (error) return { ok: false, error: errorDePostgrest(error) }
  return ok(flujoDeUnProyectoDesde(data))
}
