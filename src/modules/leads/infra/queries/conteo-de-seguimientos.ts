import type { SupabaseClient } from '@supabase/supabase-js'
import { conteoDeLaPastilla, TOPE_DE_LA_PASTILLA, type ConteoAcotado } from '@/shared/lib/conteo'
import { errorDePostgrest, ok, type Resultado } from '@/shared/lib/errores'
import type { Database } from '@/shared/types/database.types'

// La pastilla del bloque «Seguimiento»: cuántos ve quien mira (la RLS deja los suyos y los públicos de los demás), acotado. Sólo ids y uno
// de más que el tope, por `seguimientos_lead_fecha_idx`. La usan el servidor (la ficha) y el navegador (tras anotar, eliminar o deshacer).
export async function contarSeguimientosCon(
  supabase: SupabaseClient<Database>,
  leadId: string,
): Promise<Resultado<ConteoAcotado>> {
  const { data, error } = await supabase
    .from('seguimientos')
    .select('id')
    .eq('lead_id', leadId)
    .is('eliminado_en', null)
    .limit(TOPE_DE_LA_PASTILLA + 1)
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  return ok(conteoDeLaPastilla(data.length))
}
