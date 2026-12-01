import { esquemaDelArteParaCompartir, leerTextoBase, textoBaseInicial } from '@/modules/artes'
import { leerDatosDelVehiculoParaCompartir } from '../../../../_arte/pdf/datos-del-vehiculo-para-compartir'
import { rutaOcultaEnElLive } from '../../../../_live/guarda'
import {
  documentosDe,
  lasDeUnTipo,
} from '../../../../cotizaciones/[id]/compartir/arte/plantillas-del-origen'
import { abrirVehiculoParaCompartir, SIN_GUARDAR, texto } from '../abrir-vehiculo-para-compartir'

// Lo que «Compartir» de un vehículo sin cotización lee de artes al abrirse: lo mismo que `GET /cotizaciones/<id>/compartir/arte`, con los datos del vehículo y
// **sin cotización** (`datos.cotizacion` nula: el arte y el texto saltan lo que la nombra). Con la sesión de quien pide; las mismas barreras y el mismo 404 que `…/compartir`.
//
//   GET /vehiculos/<id>/compartir/arte
//   200 application/json | 307 al ingreso o a cerrar la sesión | 404 text/plain | 500 text/plain
const NO_SE_PUDO = 'No se pudieron leer las plantillas de arte. Vuelve a intentarlo.'

export async function GET(
  _peticion: Request,
  { params }: RouteContext<'/vehiculos/[id]/compartir/arte'>,
) {
  const abierto = await abrirVehiculoParaCompartir(params, NO_SE_PUDO, () =>
    rutaOcultaEnElLive('vehiculos'),
  )
  if (!abierto.ok) {
    return abierto.respuesta
  }
  const { sesion, vehiculo } = abierto
  const { origenId } = vehiculo
  const [datos, textoBase, imagen, pdf] = await Promise.all([
    leerDatosDelVehiculoParaCompartir(sesion, vehiculo),
    leerTextoBase(origenId),
    lasDeUnTipo(origenId, 'imagen'),
    lasDeUnTipo(origenId, 'pdf'),
  ])
  if (!datos.ok || datos.data === null) {
    return texto(NO_SE_PUDO, 500)
  }
  const { delOrigen } = datos.data
  const arte = esquemaDelArteParaCompartir.safeParse({
    datos: datos.data.datos,
    origen: delOrigen,
    logos: datos.data.logos,
    textoBase: textoBase?.texto ?? textoBaseInicial(delOrigen.tipo),
    plantillas: { imagen: imagen.plantillas, pdf: pdf.plantillas },
    documentos: documentosDe(imagen, pdf),
  })
  if (!arte.success) {
    return texto(NO_SE_PUDO, 500)
  }
  return Response.json(arte.data, { headers: SIN_GUARDAR })
}
