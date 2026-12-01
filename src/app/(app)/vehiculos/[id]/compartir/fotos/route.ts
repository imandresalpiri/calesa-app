import { TOPE_DE_FOTOS_PARA_COMPARTIR, type FotoParaCompartir } from '@/modules/cotizaciones'
import { leerGaleria } from '@/modules/vehiculos'
import { urlPublica } from '@/shared/lib/almacen'
import { rutaOcultaEnElLive } from '../../../../_live/guarda'
import { abrirVehiculoParaCompartir, SIN_GUARDAR, texto } from '../abrir-vehiculo-para-compartir'

// Las fotos del vehículo para «Compartir» (la vista «Fotos del vehículo»): lo mismo que `GET /cotizaciones/<id>/compartir/fotos`, a lo sumo las 24 del vehículo, cada
// una con su miniatura de 480 px y su completa de hasta 1.600 px, del bucket público `vehiculos`. Con la sesión de quien pide.
//
//   GET /vehiculos/<id>/compartir/fotos
//   200 application/json `{ fotos }` | 307 al ingreso | 404 text/plain | 500 text/plain
const NO_SE_PUDO = 'No se pudieron leer las fotos.'

export async function GET(
  _peticion: Request,
  { params }: RouteContext<'/vehiculos/[id]/compartir/fotos'>,
) {
  const abierto = await abrirVehiculoParaCompartir(params, NO_SE_PUDO, () =>
    rutaOcultaEnElLive('vehiculos'),
  )
  if (!abierto.ok) {
    return abierto.respuesta
  }
  // `vehiculos_imagenes` por `vehiculo_id` (su índice); la base no deja más de 24 por vehículo.
  const galeria = await leerGaleria(abierto.vehiculo.id)
  if (!galeria.ok) {
    return texto(NO_SE_PUDO, 500)
  }
  const fotos: FotoParaCompartir[] = galeria.data.fotos
    .slice(0, TOPE_DE_FOTOS_PARA_COMPARTIR)
    .map((foto) => ({
      id: foto.id,
      miniatura: urlPublica('vehiculos', foto.rutaMiniatura),
      completa: urlPublica('vehiculos', foto.ruta),
    }))
  return Response.json({ fotos }, { headers: SIN_GUARDAR })
}
