// Las filas de una tabla viva del catálogo, para elegir en el inspector cuáles esconde la ayuda en el Live (docs/GLOSARIO.md › «Ayuda en el Live»), con la
// sesión de quien configura (la policy de lectura decide qué ve). Por cursor `(orden, id)` (`tablas_referencia_filas_tabla_orden_idx (tabla_id, orden, id)`)
// hasta una página vacía o el tope + 1: una página corta puede ser el `max_rows` del despliegue y no el final. Réplica chica de la lectura del área `tablas`
// (un área no importa otra).
import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import type { Database } from '@/shared/types/database.types'
import type { FilaDeLaTabla } from '../../entities/diseno/filas-en-el-live'
import { MAXIMO_DE_FILAS_PARA_EL_LIVE } from '../../entities/diseno'

type Cliente = SupabaseClient<Database>

// PostgREST corta en 1.000 filas: el tope se lee por páginas.
const FILAS_POR_PEDIDO = 1000
export const SIN_LEER_LAS_FILAS = 'No pudimos leer las filas.'

const esquemaDeFila = z.object({
  id: z.guid(),
  orden: z.int(),
  valores: z.record(z.string(), z.unknown()),
})
type Fila = z.infer<typeof esquemaDeFila>

const filtroDeCursor = (ultima: Fila) =>
  `orden.gt.${String(ultima.orden)},and(orden.eq.${String(ultima.orden)},id.gt.${ultima.id})`

function paginaDeFilas(cliente: Cliente, tablaId: string, ultima: Fila | null, cuantas: number) {
  const base = cliente
    .from('tablas_referencia_filas')
    .select('id, orden, valores')
    .eq('tabla_id', tablaId)
    .eq('activa', true)
  const desde = ultima ? base.or(filtroDeCursor(ultima)) : base
  return desde.order('orden').order('id').limit(cuantas)
}

// Las filas en su orden y si había más que el tope (entonces no se eligen aquí: `filas` va vacío).
export async function leerFilasDeLaTabla(
  cliente: Cliente,
  tablaId: string,
): Promise<Resultado<{ filas: FilaDeLaTabla[]; hayMas: boolean }>> {
  if (!z.guid().safeParse(tablaId).success) return fallo('validacion', 'La tabla no es válida.')
  const filas: Fila[] = []
  for (;;) {
    const faltan = MAXIMO_DE_FILAS_PARA_EL_LIVE + 1 - filas.length
    const { data, error } = await paginaDeFilas(
      cliente,
      tablaId,
      filas.at(-1) ?? null,
      Math.min(FILAS_POR_PEDIDO, faltan),
    )
    if (error) return { ok: false, error: errorDePostgrest(error) }
    const pagina = z.array(esquemaDeFila).safeParse(data)
    if (!pagina.success) return fallo('inesperado', SIN_LEER_LAS_FILAS)
    filas.push(...pagina.data)
    if (filas.length > MAXIMO_DE_FILAS_PARA_EL_LIVE) return ok({ filas: [], hayMas: true })
    if (pagina.data.length === 0) return ok({ filas: filas.map((f) => f.valores), hayMas: false })
  }
}
