// El proyecto sin eliminar de cada vehículo de una lista, en el navegador y con la sesión de quien mira: lo que su RLS no deje ver no se dice y la base lo
// rechaza al crear. Una lectura por página de vehículos, por `repuestos_proyecto_por_vehiculo` (único por vehículo: a lo sumo una fila por id).
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/browser'
import { proyectosPorVehiculo, type ProyectoDelVehiculo } from '../../entities/proyectos/elegibles'

const NO_SE_LEYERON = 'No se pudieron revisar los proyectos de esos vehículos.'

export async function leerProyectosDeVehiculos(
  vehiculos: readonly string[],
): Promise<Resultado<Map<string, ProyectoDelVehiculo>>> {
  if (vehiculos.length === 0) {
    return ok(new Map())
  }
  try {
    const { data, error } = await createClient()
      .from('repuestos_proyectos')
      .select('id, numero, vehiculo_id')
      .in('vehiculo_id', [...vehiculos])
      .is('eliminado_en', null)
      .limit(vehiculos.length)
    if (error) {
      return { ok: false, error: errorDePostgrest(error) }
    }
    const porVehiculo = proyectosPorVehiculo(data)
    return porVehiculo === null ? fallo('inesperado', NO_SE_LEYERON) : ok(porVehiculo)
  } catch {
    return fallo('inesperado', NO_SE_LEYERON)
  }
}
