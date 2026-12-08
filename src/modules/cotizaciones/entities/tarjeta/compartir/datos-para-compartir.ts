// Lo que el servidor manda para «Compartir la cotización» (`GET /cotizaciones/<id>/compartir`): de esto, y de nada más, el navegador arma el texto en cada formato y
// zona sin volver a pedir. Las cifras llegan ya escritas desde la geometría de la tarjeta de lo guardado (sólo lo del nivel «todos», `cotizacion_tarjeta`), con el
// formato del PDF; nunca valores sueltos de lo guardado. El vehículo, sólo si quien pide lo ve. Las fotos, aparte y al pedirlas (`esquemaDeLasFotos`).
import { z } from 'zod'
import { esquemaDeLaEncima } from './encima-para-compartir'
import { VISTAS } from './vistas'

// Las fotos de un vehículo, como mucho (el tope de `vehiculos_imagenes`).
export const TOPE_DE_FOTOS_PARA_COMPARTIR = 24

// El monto y su segunda línea, con su moneda (lo que se copia y se comparte) y sin ella (lo que el panel muestra con el Modo Live).
const esquemaDeLaLinea = z.object({
  concepto: z.string().nullable(),
  monto: z.string(),
  segunda: z.string().nullable(),
  montoSinMoneda: z.string(),
  segundaSinMoneda: z.string().nullable(),
})

const esquemaDeLaVersion = z.object({
  etiqueta: z.string(),
  cotizacionId: z.guid(),
  conceptos: z.array(esquemaDeLaLinea),
  total: esquemaDeLaLinea.nullable(),
})

// Un enlace que se puede pegar: http o https, nunca otro esquema.
const esquemaDelEnlace = z.url({ protocol: /^https?$/ })

// Los atajos del asistente de IA, como mucho (los de Integraciones: decenas).
const TOPE_DE_ATAJOS = 50

const iso = z.iso.datetime({ offset: true })

// Lo que «Compartir la cotización» avisa y ofrece (los avisos, en orden, los arma `avisosDeCompartir()`): la insignia como la ve quien mira
// («Reportada» sólo para quien modera), la vigencia, la subasta pasada del vehículo (`avisoDeSubastaCerrada()` de vehiculos), cuándo se
// actualizaron sus datos y con qué se actualizan en el lugar, y lo que quien mira puede (crear una plantilla de arte en el origen, ir a
// Integraciones) con el asistente de IA.
export const esquemaDeLaSituacion = z.object({
  origenId: z.guid(),
  insignia: z.enum(['Inválida', 'Reportada']).nullable(),
  vencida: z.boolean(),
  // `YYYY-MM-DD`: el día en que vence; nulo en un vehículo sin cotización.
  venceEl: z.iso.date().nullable(),
  // La subasta del vehículo ya cerró y sigue en su tramo: cuándo (nulo sin fecha) y la situación que se nombra (nula si la base aún no la pasó).
  subastaPasada: z.object({ cierre: iso.nullable(), situacion: z.string().nullable() }).nullable(),
  // Cuándo se actualizaron los datos del vehículo y si hay una fuente de afuera (apibara encendida en un origen de subasta); nulo sin vehículo.
  actualizacion: z.object({ fecha: iso, conFuente: z.boolean() }).nullable(),
  // Con qué se actualizan en el lugar («Actualizar datos del vehículo»): apibara encendida, quien mira edita el vehículo y hay con qué
  // preguntar. Nulo si no se ofrece.
  paraActualizar: z
    .object({
      vehiculoId: z.guid(),
      origenId: z.guid(),
      entrada: z.string().min(1),
      actualizadoEn: z.string(),
      puedeConfigurar: z.boolean(),
    })
    .nullable(),
  puedeCrearPlantilla: z.boolean(),
  puedeConfigurar: z.boolean(),
  asistente: z.object({
    configurado: z.boolean(),
    atajos: z.array(z.object({ id: z.string(), nombre: z.string() })).max(TOPE_DE_ATAJOS),
  }),
})
export type SituacionParaCompartir = z.infer<typeof esquemaDeLaSituacion>

export const esquemaDeLosDatos = z.object({
  numero: z.number().int(),
  // El título que se muestra y de dónde sale (`tituloDeLaCotizacion()`): con `vehiculo`, el texto no repite el título del vehículo.
  titulo: z.object({ texto: z.string(), fuente: z.enum(['titulo', 'vehiculo', 'numero']) }),
  // Quien la creó: «Creado por» del panel.
  autor: z.string().nullable(),
  // El asesor (quien comparte): su nombre, su cargo y su WhatsApp tal como se guardó, para la firma del texto; nulo si su perfil no se leyó.
  asesor: z
    .object({ nombre: z.string(), cargo: z.string().nullable(), telefono: z.string().nullable() })
    .nullable(),
  vehiculo: z
    .object({
      id: z.guid(),
      titulo: z.string(),
      lote: z.string().nullable(),
      anio: z.number().nullable(),
      kilometraje: z.number().nullable(),
      vin: z.string().nullable(),
      enlace: esquemaDelEnlace.nullable(),
      // ISO: el cierre de la subasta (su fin o, sin él, su inicio); nulo sin subasta.
      cierre: z.iso.datetime({ offset: true }).nullable(),
      // La zona IANA del patio, o nula si no se conoce.
      zonaDelPatio: z.string().nullable(),
      // Si tiene fotos (su portada): sin ellas no se ofrece «Fotos».
      hayFotos: z.boolean(),
      // Sin fotos y quien mira edita el vehículo: el área de las fotos ofrece «Agregar fotos» (`?panel=imagenes`).
      puedeAgregarFotos: z.boolean(),
    })
    .nullable(),
  conceptos: z.array(esquemaDeLaLinea),
  total: esquemaDeLaLinea.nullable(),
  // El nombre del modo de tipo de cambio con que se guardó; nulo si la hoja no declara modos.
  modo: z.string().nullable(),
  zonaDeLaEmpresa: z.string(),
  locale: z.string(),
  // Las cotizaciones hermanas (glosario: «Cotizaciones hermanas»): los conceptos y el total de cada opción, en el orden de las opciones (con su cotización, para su
  // imagen). Sin ellas, la cotización sola.
  versiones: z.tuple([esquemaDeLaVersion, esquemaDeLaVersion]).optional(),
  situacion: esquemaDeLaSituacion,
  // En qué vista abre (`vistaAlAbrir()`): la de quien pide (`compartir.vista`; nula = la de la empresa) y la de la empresa.
  vistaPorDefecto: z.object({
    deLaPersona: z.enum(VISTAS).nullable(),
    deLaEmpresa: z.enum(VISTAS),
  }),
  // El «+» (cotizar encima y abrir la nueva): de la cadena de la hoja que la ruta ya leyó (`encimaParaCompartir()`); nulo en un vehículo sin cotización.
  encima: esquemaDeLaEncima.nullable(),
})

export type DatosParaCompartir = z.infer<typeof esquemaDeLosDatos>
export type VehiculoParaCompartir = NonNullable<DatosParaCompartir['vehiculo']>

export const esquemaDeLasFotos = z.object({
  fotos: z
    .array(z.object({ id: z.guid(), miniatura: z.url(), completa: z.url() }))
    .max(TOPE_DE_FOTOS_PARA_COMPARTIR),
})

// Con qué cotización abre «Compartir» de un vehículo (`GET /vehiculos/<id>/compartir/cotizacion`); nula si quien mira no ve ninguna.
export const esquemaDeLaCotizacionDelVehiculo = z.object({ cotizacionId: z.guid().nullable() })

export type FotoParaCompartir = z.infer<typeof esquemaDeLasFotos>['fotos'][number]

// El enlace del vehículo si se puede pegar tal cual (http o https); si no, ninguno.
export function enlaceParaCompartir(texto: string | null): string | null {
  return texto !== null && esquemaDelEnlace.safeParse(texto).success ? texto : null
}
