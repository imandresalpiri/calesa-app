import { z } from 'zod'
import { leerDocumentoParaCompartir, type TipoDeArte } from '@/modules/artes'
import { rutaOcultaEnElLive } from '../../../../../_live/guarda'
import { abrirVehiculoParaCompartir, SIN_GUARDAR, texto } from '../../abrir-vehiculo-para-compartir'

// El documento de una plantilla de arte elegida en «Compartir» de un vehículo: lo mismo que `…/cotizaciones/<id>/compartir/arte/<plantilla>`, con la plantilla del origen
// del vehículo.
//
//   GET /vehiculos/<id>/compartir/arte/<plantilla>?tipo=imagen|pdf
//   200 application/json | 307 al ingreso o a cerrar la sesión | 404 text/plain | 500 text/plain
const NO_SE_PUDO = 'No se pudo leer la plantilla de arte. Vuelve a intentarlo.'
const NO_SE_ENCONTRO = 'No se encontró esa plantilla de arte.'

const TIPOS = ['imagen', 'pdf'] as const satisfies readonly TipoDeArte[]
const esquemaDelPedido = z.object({ plantilla: z.guid(), tipo: z.enum(TIPOS) })

export async function GET(
  peticion: Request,
  { params }: RouteContext<'/vehiculos/[id]/compartir/arte/[plantilla]'>,
) {
  const abierto = await abrirVehiculoParaCompartir(params, NO_SE_PUDO, () =>
    rutaOcultaEnElLive('vehiculos'),
  )
  if (!abierto.ok) {
    return abierto.respuesta
  }
  const pedido = esquemaDelPedido.safeParse({
    plantilla: (await params).plantilla,
    tipo: new URL(peticion.url).searchParams.get('tipo'),
  })
  if (!pedido.success) {
    return texto(NO_SE_ENCONTRO, 404)
  }
  const leida = await leerDocumentoParaCompartir(pedido.data.plantilla, abierto.vehiculo.origenId)
  if (!leida.ok) {
    return texto(NO_SE_PUDO, 500)
  }
  if (leida.data === null || leida.data.tipo !== pedido.data.tipo) {
    return texto(NO_SE_ENCONTRO, 404)
  }
  return Response.json({ documento: leida.data.documento }, { headers: SIN_GUARDAR })
}
