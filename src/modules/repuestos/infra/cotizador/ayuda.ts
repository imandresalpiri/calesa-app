import 'server-only'
import { cortarAlTope } from '@/shared/lib/conteo'
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import {
  COLUMNAS_DE_AYUDA,
  TOPE_DE_FILAS_DE_AYUDA,
  TOPE_DE_TABLAS_DE_AYUDA,
  tablasDeAyudaDesde,
  type LecturaDeLaAyuda,
  type TablaDeAyuda,
} from '../../entities/cotizador/ayuda'

const NO_SE_LEYERON = 'No pudimos cargar las tablas de ayuda.'

// Las tablas de ayuda al cotizar, con el cliente de quien pide (leer pide `repuestos.cotizar` o `repuestos.configurar`). Son de configuración (20 como
// mucho, 100 filas cada una): una sola lectura con tope + 1 y las filas embebidas, también con tope + 1 por su `orden` (nada por fila).
function consulta(supabase: Awaited<ReturnType<typeof createClient>>) {
  return supabase
    .from('repuestos_cotizador_ayudas')
    .select(COLUMNAS_DE_AYUDA)
    .order('orden', { referencedTable: 'filas' })
    .limit(TOPE_DE_FILAS_DE_AYUDA + 1, { referencedTable: 'filas' })
}

/** Las activas de esa moneda, para el panel de la hoja. Nunca lanza: si falla, `{ ok: false }` y la página sigue. */
export async function leerAyudaAlCotizar({
  moneda,
}: {
  moneda: string
}): Promise<LecturaDeLaAyuda> {
  try {
    const supabase = await createClient()
    // Por `repuestos_cotizador_ayudas_moneda_idx` (moneda, orden, id) where activa; las filas, por `repuestos_cotizador_ayudas_filas_orden_key`.
    const { data, error } = await consulta(supabase)
      .eq('moneda', moneda)
      .eq('activa', true)
      .order('orden')
      .order('id')
      .limit(TOPE_DE_TABLAS_DE_AYUDA + 1)
    const tablas = error ? null : tablasDeAyudaDesde(data)
    if (tablas === null) return { ok: false }
    const { filas, hayMas } = cortarAlTope(tablas, TOPE_DE_TABLAS_DE_AYUDA)
    return { ok: true, tablas: filas, hayMas }
  } catch {
    return { ok: false }
  }
}

/** Todas, activas o no, para Configuración › «Ayuda al cotizar». */
export async function leerTablasDeAyuda(): Promise<
  Resultado<{ tablas: TablaDeAyuda[]; hayMas: boolean }>
> {
  const supabase = await createClient()
  // Por `repuestos_cotizador_ayudas_orden_idx` (orden, id); las filas, por `repuestos_cotizador_ayudas_filas_orden_key`.
  const { data, error } = await consulta(supabase)
    .order('orden')
    .order('id')
    .limit(TOPE_DE_TABLAS_DE_AYUDA + 1)
  if (error) return { ok: false, error: errorDePostgrest(error) }
  const tablas = tablasDeAyudaDesde(data)
  if (tablas === null) return fallo('inesperado', NO_SE_LEYERON)
  const { filas, hayMas } = cortarAlTope(tablas, TOPE_DE_TABLAS_DE_AYUDA)
  return ok({ tablas: filas, hayMas })
}
