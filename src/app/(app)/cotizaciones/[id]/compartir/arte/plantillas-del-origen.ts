// Lo que «Compartir» lee de artes del origen, igual para el de una cotización y el de un vehículo: la primera página de plantillas de cada tipo (imagen y
// PDF) que quien mira ve, y de cada tipo la por defecto con su documento.
import {
  leerArteParaCompartir,
  leerDocumentoParaCompartir,
  leerPlantillasParaCompartir,
  type ArteParaCompartir,
  type DocumentoDeArte,
  type PlantillasParaCompartir,
  type TipoDeArte,
} from '@/modules/artes'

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
export async function lasDeUnTipo(origenId: string, tipo: TipoDeArte): Promise<DeUnTipo> {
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

export function documentosDe(...tipos: DeUnTipo[]): ArteParaCompartir['documentos'] {
  const documentos: ArteParaCompartir['documentos'] = {}
  for (const { plantillas, documento } of tipos) {
    if (plantillas.porDefecto !== null && documento !== null) {
      documentos[plantillas.porDefecto.id] = documento
    }
  }
  return documentos
}
