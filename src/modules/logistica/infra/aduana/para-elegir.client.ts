import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { TAMANO_DE_VER_MAS } from '@/shared/lib/paginacion'
import { createClient } from '@/shared/lib/supabase/browser'
import { paginaParaDeclararDesde, type PaginaParaDeclarar } from '../../entities/aduana/para-elegir'

// La lista de «Agregar vehículos», con la sesión de quien mira (`declaracion_vehiculos_para_elegir()` es invocadora: la RLS decide qué llega). De a una página por cursor
// `(desde, id)`; sin buscar la sostiene vehiculos_cadena_idx y buscando, vehiculos_origen_listado_idx.

const NO_SE_LEYO = 'No pudimos leer la respuesta.'

export type PedidoParaElegir = {
  declaracionId: string
  origenId: string
  buscar: string | null
  soloSinDeclaracion: boolean
  // La última fila a la vista: nulo pide la primera página.
  desde: { desde: string; id: string } | null
}

export async function leerVehiculosParaDeclarar(
  pedido: PedidoParaElegir,
  signal: AbortSignal,
): Promise<Resultado<PaginaParaDeclarar>> {
  const { data, error } = await createClient()
    .rpc('declaracion_vehiculos_para_elegir', {
      p_declaracion: pedido.declaracionId,
      p_origen: pedido.origenId,
      p_solo_sin_declaracion: pedido.soloSinDeclaracion,
      p_tope: TAMANO_DE_VER_MAS,
      ...(pedido.buscar === null ? {} : { p_buscar: pedido.buscar }),
      ...(pedido.desde === null ? {} : { p_desde: pedido.desde.desde, p_id: pedido.desde.id }),
    })
    .abortSignal(signal)
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  const pagina = paginaParaDeclararDesde(data)
  return pagina === null ? fallo('inesperado', NO_SE_LEYO) : ok(pagina)
}
