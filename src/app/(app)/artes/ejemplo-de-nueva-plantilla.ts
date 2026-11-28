// La cotización de ejemplo de «Nueva plantilla» (`?panel=nueva&ejemplo=<cotización>`, el «Crear una nueva» de «Compartir la cotización»):
// su vehículo y su lead, leídos con la sesión de quien mira y la guarda del Live (`leerCotizacionDelArte`, la misma lectura que el editor).
// Sin vehículo, sin verla o con un fallo, ninguna: «Nueva plantilla» abre igual, con los datos de ejemplo.
import 'server-only'
import { cotizacionDelEjemploPedida, type EjemploDeNuevaPlantilla } from '@/modules/artes'
import type { requerirSesion } from '@/modules/equipo'
import type { ParametrosDeUrl } from '@/shared/lib/filtros'
import { leerCotizacionDelArte } from '../_arte/leer-cotizacion-del-arte'

export async function ejemploDeNuevaPlantilla(
  sesion: Awaited<ReturnType<typeof requerirSesion>>,
  parametros: ParametrosDeUrl,
): Promise<EjemploDeNuevaPlantilla | null> {
  const cotizacionId = cotizacionDelEjemploPedida(parametros)
  if (cotizacionId === null) {
    return null
  }
  const leida = await leerCotizacionDelArte(sesion, cotizacionId)
  if (!leida.ok || leida.data === null || leida.data.vehiculoId === null) {
    return null
  }
  return {
    origenId: leida.data.origenId,
    eleccion: {
      vehiculoId: leida.data.vehiculoId,
      cotizacionId,
      leadId: leida.data.respuesta.leadId,
    },
  }
}
