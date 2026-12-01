import { leerAjustes } from '@/modules/empresa'
import { editablesDe, leerSubasta } from '@/modules/vehiculos'
import { datosO } from '@/shared/lib/errores'
import { asesorQueMira, oNulo } from '../../../cotizaciones/datos-de-la-tarjeta'
import { datosParaCompartir } from '../../../cotizaciones/[id]/compartir/datos-para-compartir'
import { situacionParaCompartir } from '../../../cotizaciones/[id]/compartir/situacion-para-compartir'
import { rutaOcultaEnElLive } from '../../../_live/guarda'
import { abrirVehiculoParaCompartir, SIN_GUARDAR, texto } from './abrir-vehiculo-para-compartir'

// Lo que el panel «Compartir» necesita de un vehículo **sin cotización** (con cotización, abre la de ella: `…/compartir/cotizacion`): lo mismo que
// `GET /cotizaciones/<id>/compartir`, sin cifras ni número (el título es el del vehículo), con la situación que avisa (la subasta pasada, cuándo se actualizó,
// «Actualizar datos del vehículo») y si quien mira puede agregar fotos. Con la sesión de quien pide (la RLS decide; nunca la secret key); también es el
// control de acceso del panel.
//
//   GET /vehiculos/<id>/compartir
//   200 application/json (`DatosParaCompartir`) | 307 al ingreso o a cerrar la sesión | 404 text/plain | 500 text/plain
const NO_SE_PUDO = 'No se pudo armar el texto. Vuelve a intentarlo.'

export async function GET(
  _peticion: Request,
  { params }: RouteContext<'/vehiculos/[id]/compartir'>,
) {
  const abierto = await abrirVehiculoParaCompartir(params, NO_SE_PUDO, () =>
    rutaOcultaEnElLive('vehiculos'),
  )
  if (!abierto.ok) {
    return abierto.respuesta
  }
  const { sesion, vehiculo } = abierto
  const [subasta, asesor, ajustes, editables] = await Promise.all([
    oNulo(leerSubasta(vehiculo.id).then((lectura) => datosO(lectura))),
    asesorQueMira(),
    leerAjustes(),
    // Sólo sin fotos se ofrece «Agregar fotos»: con ellas no hace falta saberlo.
    vehiculo.portadaRuta === null
      ? editablesDe(sesion, [vehiculo])
      : Promise.resolve(new Set<string>()),
  ])
  // Sin los ajustes no se sabe en qué zona ni con qué formato decirlo: no se adivina con los de fábrica.
  if (!ajustes.ok) {
    return texto(NO_SE_PUDO, 500)
  }
  const { locale, zonaHoraria } = ajustes.data.ajustes
  const situacion = await situacionParaCompartir({
    sesion,
    cotizacion: null,
    origenId: vehiculo.origenId,
    vencida: false,
    venceEl: null,
    vehiculo,
    sincronizadoEn: subasta?.sincronizadoEn ?? null,
  })
  const datos = datosParaCompartir({
    cotizacion: null,
    vehiculo,
    subasta,
    autor: null,
    asesor,
    cifras: { conceptos: [], total: null, modo: null },
    ajustes: { locale, zonaHoraria },
    situacion,
    vistaPorDefecto: {
      deLaPersona: sesion.preferencias.vistaDeCompartir,
      deLaEmpresa: ajustes.data.ajustes.vistaDeCompartir,
    },
    puedeAgregarFotos: editables.has(vehiculo.id),
  })
  return Response.json(datos, { headers: SIN_GUARDAR })
}
