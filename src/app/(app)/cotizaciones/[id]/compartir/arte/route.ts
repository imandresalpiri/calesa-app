import {
  esquemaDelArteParaCompartir,
  leerArteParaCompartir,
  leerDocumentoParaCompartir,
  leerPlantillasParaCompartir,
  leerTextoBase,
  textoBaseInicial,
  type ArteParaCompartir,
  type DocumentoDeArte,
  type PlantillasParaCompartir,
  type TipoDeArte,
} from '@/modules/artes'
import { leerDatosDeLaCotizacionParaElPdf } from '../../../../_arte/pdf/datos-de-la-cotizacion-para-el-pdf'
import { abrirParaCompartir, conLosTiempos, SIN_GUARDAR, texto } from '../abrir-para-compartir'
import { rutaOcultaEnElLive } from '../../../../_live/guarda'

// Lo que «Compartir la cotización» lee de artes al abrirse (`ArteParaCompartir`, `artes/entities/datos/esquema-para-compartir.ts`): los datos
// reales de la guardada como los usa un arte (los mismos del PDF con plantilla: `leerDatosDeLaCotizacionParaElPdf()`), el tipo y los campos
// del origen, los logos con archivo, el texto base del origen (sin fila, el inicial de su tipo), la primera página de plantillas de imagen y
// de PDF que quien mira ve en el origen y, de cada tipo, la por defecto con su documento. Con la sesión de quien pide; las mismas barreras y
// el mismo 404 que `…/compartir`.
//
//   GET /cotizaciones/<id>/compartir/arte
//   200 application/json | 307 al ingreso o a cerrar la sesión | 404 text/plain | 500 text/plain
//
// Una lista de plantillas que no se lee sale vacía y una por defecto que no se lee o ya no se ve, nula: el panel abre con la tarjeta o el PDF
// de la cotización. Sin los datos de la cotización, 500: sin ellos no se dibuja ningún arte.
const NO_SE_PUDO = 'No se pudieron leer las plantillas de arte. Vuelve a intentarlo.'

const VACIA = { filas: [], hayMas: false }

type DeUnTipo = { plantillas: PlantillasParaCompartir; documento: DocumentoDeArte | null }

// La por defecto de un tipo, si se ve, es de ese tipo y su documento se lee.
async function laPorDefecto(origenId: string, tipo: TipoDeArte) {
  const porDefecto = await leerArteParaCompartir(origenId, tipo)
  if (!porDefecto.ok || porDefecto.data.tipo !== 'plantilla') {
    return null
  }
  const leida = await leerDocumentoParaCompartir(porDefecto.data.plantillaId, origenId)
  return leida.ok && leida.data?.tipo === tipo ? leida.data : null
}

// La primera página de un tipo y su por defecto.
async function lasDeUnTipo(origenId: string, tipo: TipoDeArte): Promise<DeUnTipo> {
  const [lista, conDocumento] = await Promise.all([
    leerPlantillasParaCompartir(origenId, tipo),
    laPorDefecto(origenId, tipo),
  ])
  const pagina = lista.ok ? lista.data : VACIA
  return {
    plantillas: { ...pagina, porDefecto: conDocumento?.plantilla ?? null },
    documento: conDocumento?.documento ?? null,
  }
}

function documentosDe(...tipos: DeUnTipo[]): ArteParaCompartir['documentos'] {
  const documentos: ArteParaCompartir['documentos'] = {}
  for (const { plantillas, documento } of tipos) {
    if (plantillas.porDefecto !== null && documento !== null) {
      documentos[plantillas.porDefecto.id] = documento
    }
  }
  return documentos
}

export async function GET(
  _peticion: Request,
  { params }: RouteContext<'/cotizaciones/[id]/compartir/arte'>,
) {
  const abierta = await abrirParaCompartir(params, NO_SE_PUDO, () =>
    rutaOcultaEnElLive('cotizaciones'),
  )
  if (!abierta.ok) {
    return abierta.respuesta
  }
  const { sesion, lectura } = abierta
  const { origenId } = lectura.hoja.cotizacion
  const [datos, textoBase, imagen, pdf] = await Promise.all([
    leerDatosDeLaCotizacionParaElPdf(sesion, lectura),
    leerTextoBase(origenId),
    lasDeUnTipo(origenId, 'imagen'),
    lasDeUnTipo(origenId, 'pdf'),
  ])
  if (!datos.ok || datos.data === null) {
    return texto(NO_SE_PUDO, 500)
  }
  const { delOrigen } = datos.data
  // Los datos son reales (`deEjemplo: false`): el esquema lo comprueba con lo demás antes de mandarlo.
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
  return Response.json(arte.data, { headers: conLosTiempos(abierta.tiempos, SIN_GUARDAR) })
}
