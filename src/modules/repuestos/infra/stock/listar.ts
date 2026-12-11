import 'server-only'
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { TAMANO_DE_PAGINA_POR_DEFECTO } from '@/shared/lib/paginacion'
import { createClient } from '@/shared/lib/supabase/server'
import {
  TOPE_DE_FASES_DEL_STOCK,
  type FaseDelStock,
  type PedidoDelStock,
} from '../../entities/stock/filtros'
import { filasDeStockDesde, paginaDeStock, type PaginaDeStock } from '../../entities/stock/listado'

const NO_SE_LEYO = 'No se pudo cargar el stock de repuestos.'

// La vista «Stock» de `/repuestos` (8.10-1; la dibuja 8.10-3) se lee con `repuestos_stock_listar()`, con la sesión de quien mira: sin `repuestos.ver` la base
// devuelve cero filas. Es el stock de un flujo (el de un origen o el de «Sin vehículo»). Por cursor `(en_stock_desde, id)` sobre `repuestos_items_en_stock_idx`, una página de `TAMANO_DE_PAGINA_POR_DEFECTO` sin selector;
// la base suma la fila de más que dice si hay otra. Sin cursor, los dos tramos van nulos (la base exige los dos o ninguno); sus tipos generados no lo admiten.
const nuloParaLaBase = <T>(valor: T | null): T => valor as T

export async function leerStock(
  flujoId: string,
  cursor: { en: string; id: string } | null,
  pedido: PedidoDelStock = { fase: null, antesDe: null },
): Promise<Resultado<PaginaDeStock>> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('repuestos_stock_listar', {
    p_flujo: flujoId,
    p_cursor_en: nuloParaLaBase(cursor?.en ?? null),
    p_cursor_id: nuloParaLaBase(cursor?.id ?? null),
    p_tamano: TAMANO_DE_PAGINA_POR_DEFECTO,
    // «Dónde está» y «Más de 30 días» los acota la base sobre lo que el índice ya trae; sin ellos, nulos.
    ...(pedido.fase ? { p_fase: pedido.fase } : {}),
    ...(pedido.antesDe ? { p_antes_de: pedido.antesDe } : {}),
  })
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  const filas = filasDeStockDesde(data)
  return filas === null
    ? fallo('inesperado', NO_SE_LEYO)
    : ok(paginaDeStock(filas, TAMANO_DE_PAGINA_POR_DEFECTO))
}

// Las fases del flujo, para «Dónde está»: configuración (≤ 30, hoy 5), nunca volumen. Por `fases_flujo_id_*` con su orden; más del tope es un error visible, no un corte en silencio.
export async function leerFasesDelStock(flujoId: string): Promise<Resultado<FaseDelStock[]>> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('fases')
    .select('id, nombre, color')
    .eq('flujo_id', flujoId)
    .order('orden', { ascending: true })
    .limit(TOPE_DE_FASES_DEL_STOCK + 1)
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  return data.length > TOPE_DE_FASES_DEL_STOCK
    ? fallo('inesperado', NO_SE_LEYO)
    : ok(data.map((f) => ({ id: f.id, nombre: f.nombre, color: f.color })))
}
