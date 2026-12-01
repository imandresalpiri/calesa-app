import { cotizacionConQueAbre, leerPaginaDeEsteVehiculo } from '@/modules/cotizaciones'
import { rutaOcultaEnElLive } from '../../../../_live/guarda'
import { abrirVehiculoParaCompartir, SIN_GUARDAR, texto } from '../abrir-vehiculo-para-compartir'

// Con qué cotización abre «Compartir» de un vehículo (`esquemaDeLaCotizacionDelVehiculo`): la aprobada y, si no hay, la más reciente que quien mira ve (lo que lee
// «De este vehículo»: la primera página, `cotizaciones_de_este_vehiculo()`); nula si no ve ninguna o el Modo Live esconde las cotizaciones (el panel abre entonces en las
// fotos). Las mismas barreras que `…/compartir`.
//
//   GET /vehiculos/<id>/compartir/cotizacion
//   200 application/json `{ cotizacionId }` | 307 al ingreso o a cerrar la sesión | 404 text/plain | 500 text/plain
const NO_SE_PUDO = 'No se pudo leer la cotización del vehículo. Vuelve a intentarlo.'

const conLa = (cotizacionId: string | null) =>
  Response.json({ cotizacionId }, { headers: SIN_GUARDAR })

export async function GET(
  _peticion: Request,
  { params }: RouteContext<'/vehiculos/[id]/compartir/cotizacion'>,
) {
  const abierto = await abrirVehiculoParaCompartir(params, NO_SE_PUDO, () =>
    rutaOcultaEnElLive('vehiculos'),
  )
  if (!abierto.ok) {
    return abierto.respuesta
  }
  if (await rutaOcultaEnElLive('cotizaciones')) {
    return conLa(null)
  }
  const pagina = await leerPaginaDeEsteVehiculo({ vehiculoId: abierto.vehiculo.id, cursor: null })
  if (!pagina.ok) {
    return pagina.error.codigo === 'sin_permiso' ? conLa(null) : texto(NO_SE_PUDO, 500)
  }
  return conLa(cotizacionConQueAbre(pagina.data))
}
