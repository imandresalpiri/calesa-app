// El lead del modal «Lead creado» cuando no está en la memoria de la pestaña (se recargó con `?panel=lead-creado&para=<id>`): su nombre,
// sus números y si está en la cartera de quien mira, en el navegador y con su sesión. Una fila de `leads_vista` por la PK de `leads`
// (`leads_pkey`); la vista y la RLS deciden si llega. Nulo si no llega.
import { z } from 'zod'
import { errorDePostgrest, ok, type Resultado } from '@/shared/lib/errores'
import { CAMPOS_DE_NUMEROS, numerosDesde } from '@/shared/lib/numeros-de-lead'
import { createClient } from '@/shared/lib/supabase/browser'
import type { LeadCreado } from '../entities/lead-creado'

const fila = z.object({
  id: z.guid(),
  nombre: z.string(),
  en_cartera: z.boolean().nullable(),
  ...CAMPOS_DE_NUMEROS,
})

export async function leerLeadCreado(id: string): Promise<Resultado<LeadCreado | null>> {
  const { data, error } = await createClient()
    .from('leads_vista')
    .select('id, nombre, en_cartera, numero, numero_propio, numero_propio_creador')
    .eq('id', id)
    .limit(1)
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  const leida = fila.safeParse(data[0])
  if (!leida.success) {
    return ok(null)
  }
  return ok({
    id: leida.data.id,
    nombre: leida.data.nombre,
    numeros: numerosDesde(leida.data),
    adoptado: false,
    enCartera: leida.data.en_cartera === true,
  })
}
