import 'server-only'
import { cache } from 'react'
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { TARJETAS_EN_LA_FICHA } from '@/shared/lib/paginacion'
import { createClient } from '@/shared/lib/supabase/server'
import {
  COLUMNAS_DE_LA_MARCA,
  aprobadasDelVehiculoDesde,
  idsAprobadosDesde,
  marcaDeLaGuardadaDesde,
} from '../../entities/aprobada/lectura'
import { ranuraAReservar, type RanuraReservada } from '../../entities/tarjetas-de-la-ficha'
import type {
  CotizacionAprobadaDelVehiculo,
  MarcaDeLaGuardada,
} from '../../entities/aprobada/tipos'

// Las lecturas de la aprobada, con el cliente de quien mira: la policy de `cotizaciones_aprobadas` espeja la de `cotizaciones`, así que cada quien lee sólo las de las
// cotizaciones que ve. Siempre por una página ya cortada (≤ 100 ids): una consulta, ninguna por fila.

const NO_SE_LEYO = 'No se pudo leer la cotización aprobada.'

// La aprobada de cada vehículo de una página del inventario con el nombre del modo de su cotización: la RPC `cotizaciones_aprobadas_de_vehiculos` (corre como quien
// mira, ≤ 100 ids) por `cotizaciones_aprobadas_pkey (vehiculo_id)` y `cotizaciones_pkey`, y `_nombre_del_modo()` una vez por versión y modo. Un vehículo sin fila no sale: «—».
export async function getAprobadasDeVehiculos(
  vehiculoIds: readonly string[],
): Promise<Resultado<CotizacionAprobadaDelVehiculo[]>> {
  if (vehiculoIds.length === 0) {
    return ok([])
  }
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('cotizaciones_aprobadas_de_vehiculos', {
    p_vehiculos: [...vehiculoIds],
  })
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  const filas = aprobadasDelVehiculoDesde(data)
  return filas ? ok(filas) : fallo('inesperado', NO_SE_LEYO)
}

// Cuáles de las cotizaciones de una página del listado son la aprobada de su vehículo, por el único `cotizaciones_aprobadas_cotizacion_id_key`.
export async function getAprobadasDeCotizaciones(
  cotizacionIds: readonly string[],
): Promise<Resultado<ReadonlySet<string>>> {
  if (cotizacionIds.length === 0) {
    return ok(new Set<string>())
  }
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('cotizaciones_aprobadas')
    .select('cotizacion_id')
    .in('cotizacion_id', [...cotizacionIds])
    .limit(cotizacionIds.length)
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  const ids = idsAprobadosDesde(data)
  return ids ? ok(ids) : fallo('inesperado', NO_SE_LEYO)
}

// Lo que la ficha necesita para reservar la ranura fija antes de leer sus tarjetas: las aprobadas que quien mira ve del lead (por `cotizaciones_aprobadas_lead_idx`, las
// finales primero y a lo sumo las que dibuja la fila) o la del vehículo (la clave primaria), cada una con su clase por `cotizaciones_pkey`; y, sólo si hay, si se ve otra
// cotización suya (dos filas por `cotizaciones_lead_creado_idx` o `cotizaciones_vehiculo_creado_idx`). Si falla, no se reserva: la fila lee lo suyo igual.
export async function getRanuraDeLaFicha(
  de: { leadId: string } | { vehiculoId: string },
): Promise<RanuraReservada> {
  const supabase = await createClient()
  const [columna, id] =
    'leadId' in de ? (['lead_id', de.leadId] as const) : (['vehiculo_id', de.vehiculoId] as const)
  const aprobadas = await supabase
    .from('cotizaciones_aprobadas')
    .select('cotizaciones!cotizaciones_aprobadas_cotizacion_id_fkey(clase)')
    .eq(columna, id)
    .order('cotizaciones(clase)', { ascending: false })
    .limit(TARJETAS_EN_LA_FICHA)
  const clases = (aprobadas.data ?? []).map((fila) => fila.cotizaciones.clase)
  if (clases.length === 0) {
    return 'ninguna'
  }
  const suyas = await supabase
    .from('cotizaciones')
    .select('id')
    .eq(columna, id)
    .is('eliminado_en', null)
    .limit(2)
  return ranuraAReservar(clases, (suyas.data?.length ?? 0) > 1)
}

// El estado de una guardada y si es la aprobada: una lectura por `cotizaciones_pkey` con el embebido por el único de `cotizaciones_aprobadas`. La usa el hueco de la
// guardada en el mismo render, por eso `cache`.
export const getMarcaDeLaGuardada = cache(
  async (cotizacionId: string): Promise<Resultado<MarcaDeLaGuardada>> => {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('cotizaciones')
      .select(COLUMNAS_DE_LA_MARCA)
      .eq('id', cotizacionId)
      .limit(1)
    if (error) {
      return { ok: false, error: errorDePostgrest(error) }
    }
    const marca = marcaDeLaGuardadaDesde(data)
    return marca ? ok(marca) : fallo('inesperado', NO_SE_LEYO)
  },
)
