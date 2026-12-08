import { encimaParaCompartir, paraCompartirDeUnaGuardada } from '@/modules/cotizaciones'
import { leerAjustes } from '@/modules/empresa'
import { leerSubasta } from '@/modules/vehiculos'
import { datosO } from '@/shared/lib/errores'
import {
  asesorQueMira,
  autorDe,
  oNulo,
  vehiculoDe,
  vehiculoDeLaTarjeta,
} from '../../datos-de-la-tarjeta'
import {
  abrirParaCompartir,
  conLosTiempos,
  NO_DISPONIBLE,
  SIN_GUARDAR,
  texto,
} from './abrir-para-compartir'
import { datosParaCompartir } from './datos-para-compartir'
import { situacionParaCompartir } from './situacion-para-compartir'
import { contextoParaCompartir, versionesParaCompartir } from './versiones'
import { rutaOcultaEnElLive } from '../../../_live/guarda'

// Lo que el panel «Compartir la cotización» necesita además del arte (`…/compartir/arte`): el título, el autor (quien la creó), el asesor (quien comparte), el
// vehículo, la situación que avisa (`situacion-para-compartir.ts`), las cifras de la tarjeta de **lo guardado** (sólo lo del nivel «todos»: `cotizacion_tarjeta`, K4) y el «+» de
// cotizar encima (de la cadena de la hoja ya leída: `encimaParaCompartir()`). Con la sesión de quien
// pide (la RLS decide; nunca la secret key). Se pide una vez por apertura; también es el control de acceso del panel. Lo comparte quien ve la cotización, sin clave
// propia (como el PDF).
//
//   GET /cotizaciones/<id>/compartir
//   200 application/json (`DatosParaCompartir`) | 307 al ingreso o a cerrar la sesión | 404 text/plain | 500 text/plain
//
// Lo que no existe, está en la papelera o no se ve es el mismo 404 que el PDF, nunca 403.
const NO_SE_PUDO = 'No se pudo armar el texto. Vuelve a intentarlo.'

const falla = (codigo: string) =>
  codigo === 'sin_permiso' ? texto(NO_DISPONIBLE, 404) : texto(NO_SE_PUDO, 500)

// La subasta del vehículo; si su lectura falla, el texto sale sin la línea del cierre.
async function subastaDe(vehiculoId: string | null) {
  return vehiculoId === null ? null : datosO(await leerSubasta(vehiculoId))
}

export async function GET(
  _peticion: Request,
  { params }: RouteContext<'/cotizaciones/[id]/compartir'>,
) {
  // La segunda barrera tras el proxy (`abrir-para-compartir.ts`).
  const abierta = await abrirParaCompartir(params, NO_SE_PUDO, () =>
    rutaOcultaEnElLive('cotizaciones'),
  )
  if (!abierta.ok) {
    return abierta.respuesta
  }
  const { sesion, id, lectura } = abierta
  const { hoja } = lectura
  const [vehiculo, subasta, autor, asesor, ajustes] = await Promise.all([
    oNulo(vehiculoDe(hoja.cotizacion.vehiculoId)),
    oNulo(subastaDe(hoja.cotizacion.vehiculoId)),
    autorDe(id),
    asesorQueMira(),
    leerAjustes(),
  ])
  // Sin los ajustes no se sabe en qué zona ni con qué formato decirlo: no se adivina con los de fábrica.
  if (!ajustes.ok) {
    return texto(NO_SE_PUDO, 500)
  }
  const { locale, zonaHoraria } = ajustes.data.ajustes
  // La cabecera de la tarjeta no se usa (el texto lleva sólo sus montos): el contexto va sin cliente ni logo.
  const comun = {
    vehiculo: vehiculoDeLaTarjeta(vehiculo),
    asesor,
    zona: zonaHoraria,
    locale,
  }
  const cifras = await paraCompartirDeUnaGuardada({
    lectura,
    contexto: contextoParaCompartir(hoja, comun),
    locale,
  })
  if (!cifras.ok) {
    return falla(cifras.error.codigo)
  }
  // La hermana disponible: los conceptos y el total de las dos opciones (glosario: «Cotizaciones hermanas»).
  const [enPar, situacion] = await Promise.all([
    versionesParaCompartir(lectura, cifras.data, comun),
    situacionParaCompartir({
      sesion,
      cotizacion: hoja.cotizacion,
      origenId: hoja.cotizacion.origenId,
      vencida: hoja.vencida,
      venceEl: hoja.venceEl,
      vehiculo,
      sincronizadoEn: subasta?.sincronizadoEn ?? null,
    }),
  ])
  const datos = datosParaCompartir({
    cotizacion: enPar ? { ...hoja.cotizacion, titulo: enPar.tituloBase } : hoja.cotizacion,
    vehiculo,
    subasta: vehiculo === null ? null : subasta,
    autor,
    asesor,
    cifras: cifras.data,
    ajustes: { locale, zonaHoraria },
    situacion,
    // La vista por defecto (docs/GLOSARIO.md): la de quien pide sale de su sesión y la de la empresa, de los ajustes ya leídos; sin consultas nuevas.
    vistaPorDefecto: {
      deLaPersona: sesion.preferencias.vistaDeCompartir,
      deLaEmpresa: ajustes.data.ajustes.vistaDeCompartir,
    },
    encima: encimaParaCompartir(hoja),
  })
  return Response.json(enPar ? { ...datos, versiones: enPar.versiones } : datos, {
    headers: conLosTiempos(abierta.tiempos, SIN_GUARDAR),
  })
}
