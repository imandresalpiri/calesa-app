// Los vehículos de una lista para elegir, en el navegador y con la sesión de quien mira: la RLS decide qué llega. Sin texto, los más recientes como el
// inventario (las no ganadas no se ofrecen); con texto, todos los que coinciden por título, VIN o lote, también una no ganada.
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { TAMANO_DE_VER_MAS } from '@/shared/lib/paginacion'
import { createClient } from '@/shared/lib/supabase/browser'
import type { Json } from '@/shared/types/database.types'
import {
  COLUMNAS_PARA_ELEGIR,
  masRecientes,
  paraElegirDeLaTabla,
  paraElegirDelInventario,
  type VehiculoParaElegir,
} from '../entities/para-elegir'
import { CONDICION_POR_DEFECTO } from '../entities/situacion'
import { FILTRO_DE_PORTADA } from '../entities/vehiculo'

const NO_SE_LEYERON = 'No se pudieron cargar los vehículos.'

export type PedidoDeVehiculosParaElegir = {
  origenes: readonly string[]
  // Lo que se busca, ya interpretado; nulo = los más recientes.
  texto: string | null
  signal: AbortSignal
}

// Una página por origen con `vehiculos_inventario()`, la lectura del inventario (cada ruta por su índice; `docs/RENDIMIENTO.md`): son los orígenes que usan
// repuestos, un catálogo corto, y van a la vez.
async function leerDelOrigen(
  origenId: string,
  { texto, signal }: PedidoDeVehiculosParaElegir,
): Promise<Resultado<VehiculoParaElegir[]>> {
  const filtro = texto === null ? CONDICION_POR_DEFECTO : ({ tipo: 'busqueda', texto } as const)
  const { data, error } = await createClient()
    .rpc('vehiculos_inventario', {
      p_origen: origenId,
      p_tamano: TAMANO_DE_VER_MAS,
      p_filtros: [filtro] as unknown as Json,
    })
    .select(`${COLUMNAS_PARA_ELEGIR}, portada_ruta`)
    .abortSignal(signal)
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  const filas = paraElegirDelInventario(data)
  return filas === null ? fallo('inesperado', NO_SE_LEYERON) : ok(filas)
}

export async function leerVehiculosParaElegir(
  pedido: PedidoDeVehiculosParaElegir,
): Promise<Resultado<{ filas: VehiculoParaElegir[]; hayMas: boolean }>> {
  const lecturas = await Promise.all(pedido.origenes.map((origen) => leerDelOrigen(origen, pedido)))
  const filas: VehiculoParaElegir[][] = []
  for (const lectura of lecturas) {
    if (!lectura.ok) {
      return lectura
    }
    filas.push(lectura.data)
  }
  return ok(masRecientes(filas, TAMANO_DE_VER_MAS))
}

// Uno por su id (el de `?vehiculo=` o el que repuso el borrador): `ok(null)` si no existe o no se ve.
export async function leerVehiculoParaElegir(
  id: string,
): Promise<Resultado<VehiculoParaElegir | null>> {
  const { data, error } = await createClient()
    .from('vehiculos')
    .select(`${COLUMNAS_PARA_ELEGIR}, vehiculos_imagenes(ruta_miniatura)`)
    .eq('id', id)
    .eq(FILTRO_DE_PORTADA.columna, FILTRO_DE_PORTADA.valor)
    .limit(1)
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  const filas = paraElegirDeLaTabla(data)
  return filas === null ? fallo('inesperado', NO_SE_LEYERON) : ok(filas[0] ?? null)
}
