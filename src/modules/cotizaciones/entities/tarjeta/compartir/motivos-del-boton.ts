// Por qué está apagado el botón único de «Compartir la cotización» y cada línea de su menú (`null`: se puede), según la vista. Imagen:
// «Compartir» abre «Copiar imagen», «Descargar imagen» y, con el menú del sistema, «Compartir con…»; texto: «Copiar texto»; PDF: «Descargar
// PDF». El motivo del botón va debajo; el de una línea, en la línea. Lo que ya está en memoria se copia o se comparte sin red; el PDF se pide.
import {
  MOTIVO_SIN_PORTAPAPELES,
  MOTIVO_SIN_PORTAPAPELES_DE_IMAGENES,
  type Capacidades,
} from '@/shared/lib/compartir'
import { MOTIVO_COLLAGE_CORTO } from './collage'
import type { VistaDeCompartir } from './vistas'

export { MOTIVO_COLLAGE_CORTO }
export const MOTIVO_SIN_RED = 'No hay conexión.'
// El PDF es de una cotización: un vehículo sin ninguna que quien mira vea no lo tiene.
export const MOTIVO_SIN_COTIZACION = 'Sin cotización'
export const MOTIVO_SIN_IMAGEN = 'La imagen todavía no está lista.'
export const MOTIVO_IMAGEN_FALLIDA = 'No se pudo armar la imagen.'
export const MOTIVO_SIN_TEXTO = 'El texto todavía no está listo.'
export const MOTIVO_SIN_FOTOS = 'Elige al menos una foto.'
export const MOTIVO_FOTOS_BAJANDO = 'Preparando las fotos…'
export const MOTIVO_UNA_SOLA_FOTO = 'Elige una sola foto para copiarla.'
export const MOTIVO_PDF_PREPARANDO = 'Preparando el PDF…'
export const MOTIVO_ASISTENTE_REDACTANDO = 'El asistente está redactando…'
export const MOTIVO_TEXTO_LARGO = 'El texto es muy largo para el asistente.'
export const MOTIVO_LIVE_SIN_EDITAR = 'En el Modo Live el texto no se edita.'
// Mientras no se sabe en qué vista abre (los datos de la apertura no llegaron), nada se comparte todavía.
export const MOTIVO_PREPARANDO = 'Preparando…'
// La caja del aviso sin red cuando la vista por defecto es el PDF y abrió en la imagen (`vistaAlAbrir()`).
export const MOTIVO_SIN_RED_CAYO_A_IMAGEN =
  'No hay conexión: se abrió en la imagen porque el PDF la necesita.'

export type EstadoDeLaParte = 'leyendo' | 'listo' | 'error'

// «Compartir con…» (el menú del sistema) sólo donde el navegador comparte archivos: el celular.
export const conMenuDelSistema = (capacidades: Capacidades) => capacidades.compartirArchivos

export type EstadoDelBoton = {
  // Lo que se ve en la imagen: un arte (la tarjeta o una plantilla de arte) o las fotos; `estado` es el del arte o del collage.
  imagen: {
    de: 'arte' | 'fotos'
    estado: EstadoDeLaParte
    fotos: { marcadas: number; listas: number; collage: boolean }
  }
  texto: { vacio: boolean; redactando: boolean }
  pdf: { preparando: boolean }
  capacidades: Capacidades
  enLinea: boolean
  sinCotizacion?: boolean
}

export type MotivosDelBoton = {
  boton: string | null
  // Sólo en la imagen: las líneas del menú de «Compartir».
  copiar: string | null
  descargar: string | null
  compartirCon: string | null
  conCompartirCon: boolean
}

function motivoDelEstado(estado: EstadoDeLaParte, enLinea: boolean): string | null {
  if (estado === 'listo') return null
  if (estado === 'error') return MOTIVO_IMAGEN_FALLIDA
  return enLinea ? MOTIVO_SIN_IMAGEN : MOTIVO_SIN_RED
}

function motivoDeLasFotos({ imagen, enLinea }: EstadoDelBoton): string | null {
  const { marcadas, listas, collage } = imagen.fotos
  if (collage && marcadas < 2) return MOTIVO_COLLAGE_CORTO
  if (marcadas === 0) return MOTIVO_SIN_FOTOS
  if (listas < marcadas) return enLinea ? MOTIVO_FOTOS_BAJANDO : MOTIVO_SIN_RED
  return collage ? motivoDelEstado(imagen.estado, enLinea) : null
}

function deLaImagen(e: EstadoDelBoton): MotivosDelBoton {
  const boton =
    e.imagen.de === 'fotos' ? motivoDeLasFotos(e) : motivoDelEstado(e.imagen.estado, e.enLinea)
  const variasSueltas =
    e.imagen.de === 'fotos' && !e.imagen.fotos.collage && e.imagen.fotos.marcadas > 1
  const copiar =
    boton ??
    (variasSueltas ? MOTIVO_UNA_SOLA_FOTO : null) ??
    (e.capacidades.portapapelesDeImagenes ? null : MOTIVO_SIN_PORTAPAPELES_DE_IMAGENES)
  return {
    boton,
    copiar,
    descargar: boton,
    compartirCon: boton,
    conCompartirCon: conMenuDelSistema(e.capacidades),
  }
}

function soloElBoton(boton: string | null): MotivosDelBoton {
  return { boton, copiar: null, descargar: null, compartirCon: null, conCompartirCon: false }
}

function motivoDelTexto({ texto, capacidades }: EstadoDelBoton): string | null {
  if (texto.redactando) return MOTIVO_ASISTENTE_REDACTANDO
  if (texto.vacio) return MOTIVO_SIN_TEXTO
  return capacidades.portapapeles ? null : MOTIVO_SIN_PORTAPAPELES
}

function motivoDelPdf({ pdf, enLinea, sinCotizacion }: EstadoDelBoton): string | null {
  if (sinCotizacion === true) return MOTIVO_SIN_COTIZACION
  if (!enLinea) return MOTIVO_SIN_RED
  return pdf.preparando ? MOTIVO_PDF_PREPARANDO : null
}

// `vista` nula: todavía no se sabe en cuál abre.
export function motivosDelBoton(
  vista: VistaDeCompartir | null,
  estado: EstadoDelBoton,
): MotivosDelBoton {
  if (vista === null) {
    return {
      boton: MOTIVO_PREPARANDO,
      copiar: MOTIVO_PREPARANDO,
      descargar: MOTIVO_PREPARANDO,
      compartirCon: MOTIVO_PREPARANDO,
      conCompartirCon: false,
    }
  }
  if (vista === 'imagen') return deLaImagen(estado)
  return soloElBoton(vista === 'texto' ? motivoDelTexto(estado) : motivoDelPdf(estado))
}
