// Lo que «Compartir la cotización» avisa antes de compartir, en orden: inválida, reportada (sólo para quien la insignia se la muestra), subasta
// pasada, vencida y lo que le falta a la plantilla de arte elegida. Avisa y deja compartir: el botón nunca se apaga por un aviso. Se ve uno a
// la vez, en un hueco de alto reservado; «Compartir igual» lo descarta y pasa al siguiente. «Descartada» no tiene aviso: descartar quita los
// reportes y la cotización vuelve a activa. Las acciones van como datos; las dibuja y ejecuta el panel.
import { formatearFecha, formatearFechaHoraConZona } from '@/shared/lib/fechas'
import type { SituacionParaCompartir } from './datos-para-compartir'

export type ClaveDelAviso = 'invalida' | 'reportada' | 'subasta' | 'vencida' | 'faltan'

export type AccionDeCompartir =
  { tipo: 'usar_la_tarjeta'; etiqueta: string } | { tipo: 'compartir_igual'; etiqueta: string }

export type AvisoDeCompartir = {
  clave: ClaveDelAviso
  texto: string
  acciones: AccionDeCompartir[]
}

export const AVISO_INVALIDA = 'Esta cotización está marcada como inválida.'
export const AVISO_REPORTADA = 'Esta cotización tiene reportes.'
export const AVISO_SIGUE_CERRADA = 'Consultada: la subasta sigue cerrada.'

const COMPARTIR_IGUAL: AccionDeCompartir = { tipo: 'compartir_igual', etiqueta: 'Compartir igual' }
const USAR_LA_TARJETA: AccionDeCompartir = { tipo: 'usar_la_tarjeta', etiqueta: 'Usar la tarjeta' }
// Sin cotización no hay tarjeta: lo que se ofrece en su lugar son las fotos del vehículo.
const VER_LAS_FOTOS: AccionDeCompartir = { tipo: 'usar_la_tarjeta', etiqueta: 'Ver las fotos' }

// Los primeros 5 de lo que falta y «y N más», como el aviso del editor (`textoDeLoQueFalta()` de artes).
const TOPE_DE_LO_QUE_FALTA = 5

function listaDeLoQueFalta(nombres: readonly string[]): string {
  const primeros = nombres.slice(0, TOPE_DE_LO_QUE_FALTA)
  const resto = nombres.length - primeros.length
  if (resto > 0) return `${primeros.join(', ')} y ${String(resto)} más`
  if (primeros.length < 2) return primeros[0] ?? ''
  return `${primeros.slice(0, -1).join(', ')} y ${primeros.at(-1) ?? ''}`
}

export const avisoDeLoQueFalta = (nombres: readonly string[]) =>
  `A esta plantilla de arte le faltan datos: ${listaDeLoQueFalta(nombres)}.`

type Situacion = Pick<SituacionParaCompartir, 'insignia' | 'vencida' | 'venceEl' | 'subastaPasada'>

export type EntradaDeLosAvisos = {
  situacion: Situacion
  // Lo que le falta a la plantilla de arte elegida (los nombres de `Falta` de artes: «la foto 3», «el VIN»); vacío si nada o sin plantilla.
  faltan: readonly string[]
  // La zona con que se dice el cierre de la subasta (la del patio o, sin ella, la de la empresa) y la de la empresa para el vencimiento.
  zonaDelCierre: string
  zona: string
  // Ya se actualizaron los datos en el panel (el ícono junto al botón) y la subasta sigue cerrada: el aviso lo dice.
  consultada: boolean
  // Un vehículo sin cotización: ni vigencia ni tarjeta a la que volver.
  sinCotizacion?: boolean
}

function avisoDeLaSubasta({ situacion, zonaDelCierre, consultada }: EntradaDeLosAvisos) {
  const pasada = situacion.subastaPasada
  if (pasada === null) return null
  const cuando =
    pasada.cierre === null
      ? 'La subasta de este vehículo ya cerró.'
      : `La subasta de este vehículo cerró el ${formatearFechaHoraConZona(pasada.cierre, { zona: zonaDelCierre })}.`
  const conSituacion =
    pasada.situacion === null ? cuando : `${cuando} Situación: ${pasada.situacion}.`
  const texto = consultada ? `${AVISO_SIGUE_CERRADA} ${conSituacion}` : conSituacion
  return { clave: 'subasta', texto, acciones: [COMPARTIR_IGUAL] } satisfies AvisoDeCompartir
}

export function avisosDeCompartir(entrada: EntradaDeLosAvisos): AvisoDeCompartir[] {
  const { situacion, faltan, zona } = entrada
  const avisos: (AvisoDeCompartir | null)[] = [
    situacion.insignia === 'Inválida'
      ? { clave: 'invalida', texto: AVISO_INVALIDA, acciones: [COMPARTIR_IGUAL] }
      : null,
    situacion.insignia === 'Reportada'
      ? { clave: 'reportada', texto: AVISO_REPORTADA, acciones: [COMPARTIR_IGUAL] }
      : null,
    avisoDeLaSubasta(entrada),
    situacion.vencida && situacion.venceEl !== null
      ? {
          clave: 'vencida',
          texto: `Esta cotización venció el ${formatearFecha(situacion.venceEl, { zona })}.`,
          acciones: [COMPARTIR_IGUAL],
        }
      : null,
    faltan.length === 0
      ? null
      : {
          clave: 'faltan',
          texto: avisoDeLoQueFalta(faltan),
          acciones: [
            entrada.sinCotizacion === true ? VER_LAS_FOTOS : USAR_LA_TARJETA,
            COMPARTIR_IGUAL,
          ],
        },
  ]
  return avisos.filter((a) => a !== null)
}

// El que se ve: el primero que no se descartó con «Compartir igual».
export function avisoALaVista(
  avisos: readonly AvisoDeCompartir[],
  descartados: ReadonlySet<ClaveDelAviso>,
): AvisoDeCompartir | null {
  return avisos.find((a) => !descartados.has(a.clave)) ?? null
}
