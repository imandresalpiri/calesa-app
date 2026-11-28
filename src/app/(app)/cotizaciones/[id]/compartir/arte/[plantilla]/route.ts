import { z } from 'zod'
import { leerDocumentoParaCompartir, type TipoDeArte } from '@/modules/artes'
import { abrirParaCompartir, SIN_GUARDAR, texto } from '../../abrir-para-compartir'
import { rutaOcultaEnElLive } from '../../../../../_live/guarda'

// El documento de una plantilla de arte elegida en «Compartir la cotización» (`esquemaDelDocumentoParaCompartir`): la de la por defecto llega
// con `…/compartir/arte`; las demás, al elegirlas. La plantilla tiene que ser del origen de la cotización, del tipo de la vista que la pide
// (`?tipo=imagen|pdf`) y verse con la sesión de quien pide; si no, o si su documento ya no se lee, 404 con su propio texto (el panel vuelve a
// la tarjeta o al PDF de la cotización). Las mismas barreras que `…/compartir`.
//
//   GET /cotizaciones/<id>/compartir/arte/<plantilla>?tipo=imagen|pdf
//   200 application/json | 307 al ingreso o a cerrar la sesión | 404 text/plain | 500 text/plain
const NO_SE_PUDO = 'No se pudo leer la plantilla de arte. Vuelve a intentarlo.'
const NO_SE_ENCONTRO = 'No se encontró esa plantilla de arte.'

const TIPOS = ['imagen', 'pdf'] as const satisfies readonly TipoDeArte[]
const esquemaDelPedido = z.object({ plantilla: z.guid(), tipo: z.enum(TIPOS) })

export async function GET(
  peticion: Request,
  { params }: RouteContext<'/cotizaciones/[id]/compartir/arte/[plantilla]'>,
) {
  const abierta = await abrirParaCompartir(params, NO_SE_PUDO, () =>
    rutaOcultaEnElLive('cotizaciones'),
  )
  if (!abierta.ok) {
    return abierta.respuesta
  }
  const pedido = esquemaDelPedido.safeParse({
    plantilla: (await params).plantilla,
    tipo: new URL(peticion.url).searchParams.get('tipo'),
  })
  if (!pedido.success) {
    return texto(NO_SE_ENCONTRO, 404)
  }
  const { origenId } = abierta.lectura.hoja.cotizacion
  const leida = await leerDocumentoParaCompartir(pedido.data.plantilla, origenId)
  if (!leida.ok) {
    return texto(NO_SE_PUDO, 500)
  }
  if (leida.data === null || leida.data.tipo !== pedido.data.tipo) {
    return texto(NO_SE_ENCONTRO, 404)
  }
  return Response.json({ documento: leida.data.documento }, { headers: SIN_GUARDAR })
}
