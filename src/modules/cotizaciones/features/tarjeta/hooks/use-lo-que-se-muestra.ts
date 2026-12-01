'use client'

import { useState } from 'react'
import type { ArteParaCompartir, PlantillasParaCompartir } from '@/modules/artes/client'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import type { DatosParaCompartir } from '../../../entities/tarjeta/compartir/datos-para-compartir'
import {
  imagenALaVista,
  FOTOS,
  PDF_DE_HOY,
  pdfALaVista,
  plantillaElegida,
  TARJETA,
  type EleccionDeImagen,
  type EleccionDePdf,
} from '../../../entities/tarjeta/compartir/lo-que-se-muestra'
import type { FuenteDeCompartir } from '../../../entities/tarjeta/compartir/fuente'
import type { EstadoDeLaParte } from '../../../entities/tarjeta/compartir/motivos-del-boton'
import type { VistaDeCompartir } from '../../../entities/tarjeta/compartir/vistas'
import { LEYENDO, useArteElegido, type ArteElegido, type Lamina } from './use-arte-elegido'
import type { ArteParaDibujar } from './use-arte-para-dibujar'
import type { useDibujosDelArte } from './use-dibujos-del-arte'
import { useImagenDeLaTarjeta } from './use-imagen-de-la-tarjeta'
import type { ParteDeCompartir } from './use-parte-de-compartir'

type Entrada = {
  // De dónde sale: con una cotización, su tarjeta; sin ella, sólo el vehículo (no hay tarjeta ni PDF de la cotización).
  fuente: FuenteDeCompartir
  vista: VistaDeCompartir
  arte: ArteParaCompartir | null
  // La lectura de artes falló: sin plantillas, la tarjeta y el PDF de la cotización.
  sinArte: boolean
  dibujo: ArteParaDibujar | null
  dibujos: ReturnType<typeof useDibujosDelArte>
  versiones: DatosParaCompartir['versiones'] | null
  conFotos: boolean
  live: boolean
  lectura: number
}

const estadoDe = (parte: ParteDeCompartir<unknown>): EstadoDeLaParte =>
  parte.estado === 'listo' ? 'listo' : parte.estado === 'error' ? 'error' : 'leyendo'

function laminaDeLaTarjeta(
  parte: ParteDeCompartir<{ url: string }>,
  live: boolean,
  reintentar: () => void,
): Lamina {
  if (parte.estado === 'listo') {
    return {
      estado: 'listo',
      paginas: [parte.dato.url],
      moneda: live ? 'sin' : 'con',
      medidas: null,
    }
  }
  return parte.estado === 'error' ? { estado: 'error', reintentar } : LEYENDO
}

const plantillaDe = (
  eleccion: EleccionDeImagen | EleccionDePdf | null,
  plantillas: PlantillasParaCompartir | undefined,
) => (eleccion === null || plantillas === undefined ? null : plantillaElegida(eleccion, plantillas))

// Lo elegido (estado local de esta apertura: nada va a la URL) y lo que se vería con eso, antes de saber si la plantilla de arte todavía se ve.
function useElecciones({ arte, sinArte, conFotos, fuente }: Entrada) {
  const [imagenElegida, elegirImagen] = useState<EleccionDeImagen | null>(null)
  const [pdfElegido, elegirPdf] = useState<EleccionDePdf | null>(null)
  const plantillas = arte?.plantillas
  const sabido = arte !== null || sinArte
  return {
    plantillas,
    elegirImagen,
    elegirPdf,
    imagen: sabido
      ? imagenALaVista(imagenElegida, {
          plantillas: plantillas?.imagen ?? null,
          conFotos,
          sinCotizacion: fuente.tipo === 'vehiculo',
        })
      : null,
    pdf: sabido ? pdfALaVista(pdfElegido, plantillas?.pdf ?? null) : null,
  }
}

type DeLaTarjeta = ReturnType<typeof useImagenDeLaTarjeta>

function laImagen(
  imagen: EleccionDeImagen | null,
  { tarjeta, deLaTarjeta, arte }: { tarjeta: DeLaTarjeta; deLaTarjeta: Lamina; arte: ArteElegido },
) {
  if (imagen === null) return { lamina: LEYENDO, png: null, estado: 'leyendo' as const }
  if (imagen.tipo !== 'tarjeta') return { lamina: arte.lamina, png: arte.png, estado: arte.estado }
  const { parte } = tarjeta.imagen
  return {
    lamina: deLaTarjeta,
    png: parte.estado === 'listo' ? parte.dato.png : null,
    estado: estadoDe(parte),
  }
}

function laminaDelPdf(pdf: EleccionDePdf | null, deLaTarjeta: Lamina, arte: ArteElegido): Lamina {
  if (pdf === null) return LEYENDO
  return pdf.tipo === 'de_hoy' ? deLaTarjeta : arte.lamina
}

function faltanALaVista(
  vista: Entrada['vista'],
  {
    imagen,
    pdf,
    deLaImagen,
    delPdf,
  }: {
    imagen: EleccionDeImagen | null
    pdf: EleccionDePdf | null
    deLaImagen: ArteElegido
    delPdf: ArteElegido
  },
): readonly string[] {
  if (vista === 'imagen' && imagen?.tipo === 'plantilla') return deLaImagen.faltan
  if (vista === 'pdf' && pdf?.tipo === 'plantilla') return delPdf.faltan
  return []
}

// Qué muestra cada vista de «Compartir la cotización» y lo que hace falta para mostrarlo: lo elegido, la caída a la tarjeta o al PDF de la
// cotización (sin plantillas, una que el selector no ofrece o una que ya no se ve), la imagen de la tarjeta (sólo si se la mira: la tarjeta
// elegida o el PDF de la cotización a la vista) y las plantillas de arte elegidas con sus dibujos. Mientras no llega lo de artes, `eleccion`
// es nula: no se sabe cuál es la por defecto.
export function useLoQueSeMuestra(e: Entrada) {
  const elecciones = useElecciones(e)
  const apertura = {
    fuente: e.fuente,
    arte: e.arte,
    dibujo: e.dibujo,
    dibujos: e.dibujos,
  }
  const comun = { live: e.live, lectura: e.lectura }
  const deLaImagen = useArteElegido(apertura, {
    ...comun,
    plantilla: plantillaDe(elecciones.imagen, elecciones.plantillas?.imagen),
    tipo: 'imagen',
    conCopia: true,
  })
  const delPdf = useArteElegido(apertura, {
    ...comun,
    plantilla: plantillaDe(elecciones.pdf, elecciones.plantillas?.pdf),
    tipo: 'pdf',
    conCopia: false,
  })
  const sinCotizacion = e.fuente.tipo === 'vehiculo'
  const imagen = deLaImagen.noEncontrado ? (sinCotizacion ? FOTOS : TARJETA) : elecciones.imagen
  const pdf = delPdf.noEncontrado ? PDF_DE_HOY : elecciones.pdf
  const conLaTarjeta =
    !sinCotizacion && (imagen?.tipo === 'tarjeta' || (e.vista === 'pdf' && pdf?.tipo === 'de_hoy'))
  const tarjeta = useImagenDeLaTarjeta(e.fuente.id, {
    ...comun,
    pedir: useAbiertoAlgunaVez(conLaTarjeta),
    versiones: e.versiones,
  })
  const deLaTarjeta = laminaDeLaTarjeta(tarjeta.vista.parte, e.live, tarjeta.vista.reintentar)
  return {
    imagen: {
      eleccion: imagen,
      elegir: elecciones.elegirImagen,
      ...laImagen(imagen, { tarjeta, deLaTarjeta, arte: deLaImagen }),
    },
    pdf: {
      eleccion: pdf,
      elegir: elecciones.elegirPdf,
      lamina: laminaDelPdf(pdf, deLaTarjeta, delPdf),
    },
    // Lo que falta dibujar fuera de la vista: lo de la vista a la vista (la imagen sigue dibujándose desde el texto).
    pedidos: e.vista === 'pdf' ? delPdf.pedidos : deLaImagen.pedidos,
    // Lo que le falta a la plantilla de arte a la vista (en el texto, ninguna).
    faltan: faltanALaVista(e.vista, { imagen, pdf, deLaImagen, delPdf }),
  }
}
