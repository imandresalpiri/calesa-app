'use client'

import {
  compartirConElSistema,
  copiarImagen,
  copiarTexto,
  descargarArchivo,
  pngDesde,
} from '@/shared/lib/compartir'
import { MENSAJE_INESPERADO } from '@/shared/lib/errores'
import { avisar, avisarError, avisarExito } from '@/shared/ui/toasts'
import type { FotoBajada } from './use-fotos-marcadas'

const FALLO = { codigo: 'inesperado', mensaje: MENSAJE_INESPERADO } as const

const extensionDe = (blob: Blob) =>
  blob.type === 'image/png' ? 'png' : blob.type === 'image/jpeg' ? 'jpg' : 'webp'

// Lo que sale de la vista de imagen como archivos, con su nombre: una imagen armada (la tarjeta, una plantilla de arte o el collage) en PNG o
// las fotos marcadas como están guardadas, en el orden en que se marcaron.
export type LoQueSeComparte =
  { tipo: 'imagen'; png: Blob } | { tipo: 'fotos'; fotos: readonly FotoBajada[] }

export function archivosDe(lo: LoQueSeComparte, numero: number): File[] {
  if (lo.tipo === 'imagen') {
    return [new File([lo.png], `cotizacion-${String(numero)}.png`, { type: 'image/png' })]
  }
  return lo.fotos.map(
    ({ blob, numero: deLaGrilla }) =>
      new File([blob], `${String(numero)}-foto-${String(deLaGrilla)}.${extensionDe(blob)}`, {
        type: blob.type,
      }),
  )
}

async function hacer(accion: () => Promise<void>, hecho: string) {
  try {
    await accion()
    avisarExito(hecho)
  } catch {
    avisarError(FALLO)
  }
}

// «Copiar imagen»: una sola (la armada o la única foto marcada), en PNG.
export function copiarLaImagen(lo: LoQueSeComparte) {
  const imagen = lo.tipo === 'imagen' ? lo.png : (lo.fotos[0]?.blob ?? null)
  if (imagen !== null) {
    void hacer(
      () => copiarImagen(lo.tipo === 'imagen' ? imagen : pngDesde(imagen)),
      'Imagen copiada',
    )
  }
}

export function descargarLaImagen(lo: LoQueSeComparte, numero: number) {
  for (const archivo of archivosDe(lo, numero)) {
    descargarArchivo(archivo, archivo.name)
  }
}

// «Compartir con…»: el menú del sistema con los archivos y el texto del envío como mensaje, sin esperar nada antes (Safari pierde el gesto). Si
// el gesto ya venció, se pide tocar otra vez.
export async function compartirConElMenu(
  lo: LoQueSeComparte,
  numero: number,
  texto: string | null,
) {
  try {
    await compartirConElSistema(texto ?? '', archivosDe(lo, numero))
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotAllowedError') {
      avisar('Vuelve a tocar «Compartir con…».')
      return
    }
    avisarError(FALLO)
  }
}

export function copiarElTexto(texto: string) {
  void hacer(() => copiarTexto(texto), 'Texto copiado')
}
