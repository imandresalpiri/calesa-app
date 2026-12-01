'use client'

import { useEffect } from 'react'
import { pngDesde } from '@/shared/lib/compartir'
import { fallo, ok, type Resultado } from '@/shared/lib/errores'
import {
  adelantarLaImagen,
  apilarImagenes,
  pedirLaImagenParaCompartir,
  tomarLaAdelantada,
} from '../../../areas/tarjeta/composicion-compartir.client'
import type { DatosParaCompartir } from '../../../entities/tarjeta/compartir/datos-para-compartir'
import { useParteDeCompartir } from './use-parte-de-compartir'

// La imagen de la tarjeta lista para compartir: la URL del blob para mostrarla y el PNG que piden el portapapeles y el menú del sistema (armado antes del toque).
export type ImagenDeLaTarjetaParaCompartir = { url: string; png: Blob }

const NO_SE_ARMO = 'No se pudo armar la imagen.'

// Una imagen o las de las hermanas apiladas, en el orden de las opciones (glosario: «Cotizaciones hermanas»): si una no llega, ninguna. La primera lectura
// toma la adelantada al abrir (`conAdelantada`); tras releer los datos, se pide de nuevo.
async function leerLasImagenes(
  ids: readonly string[],
  senal: AbortSignal,
  { sinMoneda, conAdelantada }: { sinMoneda: boolean; conAdelantada: boolean },
): Promise<Resultado<ImagenDeLaTarjetaParaCompartir>> {
  const webps = await Promise.all(
    ids.map(
      (id) =>
        (conAdelantada ? tomarLaAdelantada(id, { sinMoneda }) : null) ??
        pedirLaImagenParaCompartir(id, senal, { sinMoneda }),
    ),
  )
  const [a, b] = webps
  if (!a?.ok) return a ?? fallo('inesperado', NO_SE_ARMO)
  if (b !== undefined && !b.ok) return b
  try {
    // La vista sin moneda sólo se mira: no hace falta pasarla a PNG.
    const sola = sinMoneda ? a.data : await pngDesde(a.data)
    const blob = b === undefined ? sola : await apilarImagenes(a.data, b.data)
    return ok({ url: URL.createObjectURL(blob), png: blob })
  } catch {
    return fallo('inesperado', NO_SE_ARMO)
  }
}

// La imagen de la tarjeta de esta cotización, pedida al abrir a la par de los datos y sin esperar a saber si se mira (`adelantarLaImagen()`): su
// armado es lo más largo de la apertura. Con un id que no vale (`activo` falso), nada.
export function useImagenAdelantada(
  id: string,
  { activo, live }: { activo: boolean; live: boolean },
) {
  useEffect(() => {
    if (!activo) return
    adelantarLaImagen(id)
    if (live) adelantarLaImagen(id, { sinMoneda: true })
  }, [id, activo, live])
}

const soltarLaImagen = (imagen: { url: string }) => {
  URL.revokeObjectURL(imagen.url)
}

// La imagen de la tarjeta de la cotización (o de las hermanas), sólo cuando se la necesita (`pedir`: la tarjeta elegida en la imagen o el PDF
// de la cotización en el PDF) y otra vez tras releer los datos (`lectura`). Con el Modo Live, además, la vista sin moneda: lo que se ve. La
// completa se pide igual: es la que se copia y se comparte, armada antes del toque (Safari no copia tras un `await`). La de esta cotización ya se pidió al
// abrirse (`useImagenAdelantada()`): la primera lectura la toma.
export function useImagenDeLaTarjeta(
  id: string,
  {
    pedir,
    live,
    versiones,
    lectura,
  }: {
    pedir: boolean
    live: boolean
    versiones: DatosParaCompartir['versiones'] | null
    lectura: number
  },
) {
  // Hasta que lleguen los datos no se sabe si son hermanas: no se lee nada.
  const ids = versiones === null ? [] : versiones ? versiones.map((v) => v.cotizacionId) : [id]
  const clave = pedir && ids.length > 0 ? `${ids.join(':')}:${String(lectura)}` : null
  const conAdelantada = lectura === 0
  const imagen = useParteDeCompartir(
    (senal) => leerLasImagenes(ids, senal, { sinMoneda: false, conAdelantada }),
    clave,
    soltarLaImagen,
  )
  const sinMoneda = useParteDeCompartir(
    (senal) => leerLasImagenes(ids, senal, { sinMoneda: true, conAdelantada }),
    live && clave !== null ? `sin:${clave}` : null,
    soltarLaImagen,
  )
  return { imagen, vista: live ? sinMoneda : imagen }
}
