// Lo que «Compartir la cotización» lee de artes al abrirse (`GET /cotizaciones/<id>/compartir/arte`, lo arma `src/app`): los datos reales
// de la cotización como los usa un arte (`DatosDelArte`, con los montos escritos con y sin moneda), el origen con los campos de su ficha (el
// catálogo se arma en el navegador con `variablesDelArte()`), los logos con archivo, el texto base del origen, las plantillas de arte que quien
// mira puede usar en ese origen (una página por tipo, sin miniaturas, con la por defecto) y el documento de cada por defecto. El documento de
// otra plantilla se pide al elegirla (`GET …/compartir/arte/<plantilla>`, `esquemaDelDocumentoParaCompartir`). Puro.
import { TAMANO_DE_VER_MAS } from '@/shared/lib/paginacion'
import { z } from 'zod'
import { esquemaDelDocumento } from '../documento'
import { CLAVES_DE_FORMATO, type ClaveDeFormato } from '../formatos'
import { LARGO_MAXIMO_DEL_TEXTO_BASE } from './texto-base'
import {
  esquemaDeLaCotizacionDelArte,
  esquemaDelVehiculoDelArte,
  REDES_DEL_ARTE,
  type DatosDelArte,
} from './tipos'

// Los topes de lo que llega: los campos de una ficha y los logos son de configuración (decenas).
const TOPE_DE_CAMPOS = 200
const TOPE_DE_LOGOS = 20

const esquemaDeLosDatos = z.object({
  deEjemplo: z.literal(false),
  vehiculo: esquemaDelVehiculoDelArte.nullable(),
  cotizacion: esquemaDeLaCotizacionDelArte.nullable(),
  lead: z.object({ nombre: z.string() }).nullable(),
  asesor: z
    .object({ nombre: z.string(), cargo: z.string().nullable(), whatsapp: z.string().nullable() })
    .nullable(),
  empresa: z.object({
    nombre: z.string(),
    web: z.string().nullable(),
    redes: z.partialRecord(z.enum(REDES_DEL_ARTE), z.string()),
    zona: z.string(),
    locale: z.string(),
  }),
}) satisfies z.ZodType<DatosDelArte>

// Una plantilla de arte que se ofrece en el selector: sin miniatura (ahorra una URL firmada por fila).
const esquemaDeLaPlantilla = z.object({
  id: z.guid(),
  nombre: z.string(),
  formato: z.enum(CLAVES_DE_FORMATO),
  ancho: z.number().positive(),
  alto: z.number().positive(),
})
export type PlantillaParaCompartir = z.infer<typeof esquemaDeLaPlantilla>

// Las de un tipo: la primera página (`TAMANO_DE_VER_MAS`), si hay más (el selector ofrece «Ver más en Artes») y la por defecto de quien mira
// si todavía la ve y su documento se lee (nula: la tarjeta o el PDF de la cotización), con su fila: puede no estar en la primera página.
const esquemaDeLasDeUnTipo = z.object({
  filas: z.array(esquemaDeLaPlantilla).max(TAMANO_DE_VER_MAS),
  hayMas: z.boolean(),
  porDefecto: esquemaDeLaPlantilla.nullable(),
})
export type PlantillasParaCompartir = z.infer<typeof esquemaDeLasDeUnTipo>

export const esquemaDelArteParaCompartir = z.object({
  datos: esquemaDeLosDatos,
  origen: z.object({
    tipo: z.enum(['subasta', 'manual']),
    campos: z
      .array(z.object({ clave: z.string(), etiqueta: z.string(), activo: z.boolean() }))
      .max(TOPE_DE_CAMPOS),
  }),
  logos: z
    .array(
      z.object({
        id: z.string(),
        nombre: z.string(),
        ancho: z.number().nullable(),
        alto: z.number().nullable(),
      }),
    )
    .max(TOPE_DE_LOGOS),
  textoBase: z.string().max(LARGO_MAXIMO_DEL_TEXTO_BASE),
  plantillas: z.object({ imagen: esquemaDeLasDeUnTipo, pdf: esquemaDeLasDeUnTipo }),
  // El documento de cada plantilla de arte por defecto, por su id: no se pide dos veces.
  documentos: z.record(z.guid(), esquemaDelDocumento),
})
export type ArteParaCompartir = z.infer<typeof esquemaDelArteParaCompartir>

export const esquemaDelDocumentoParaCompartir = z.object({ documento: esquemaDelDocumento })

// Una plantilla de la lista, como fila del selector (lo que `src/app` arma de lo leído).
export function plantillaParaCompartir(p: {
  id: string
  nombre: string
  formato: ClaveDeFormato
  ancho: number
  alto: number
}): PlantillaParaCompartir {
  return { id: p.id, nombre: p.nombre, formato: p.formato, ancho: p.ancho, alto: p.alto }
}
