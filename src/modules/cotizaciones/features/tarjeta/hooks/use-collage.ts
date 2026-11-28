'use client'

import { FORMATOS_DE_ARTE } from '@/modules/artes/client'
import { fallo, ok, type Resultado } from '@/shared/lib/errores'
import { armarElCollage } from '../../../areas/tarjeta/composicion-compartir.client'
import type { Medidas } from '../../../entities/tarjeta/compartir/area-de-compartir'
import {
  acomodoDelCollage,
  avisoDelCollage,
  celdasDelCollage,
  type FormatoDelCollage,
} from '../../../entities/tarjeta/compartir/collage'
import type { Lamina } from './use-arte-elegido'
import type { FotoBajada } from './use-fotos-marcadas'
import { useParteDeCompartir } from './use-parte-de-compartir'

// Lo que se espera tras el último cambio (una foto marcada, otro formato) antes de rearmar: tocar varias seguidas arma una sola vez.
export const ESPERA_DEL_COLLAGE_MS = 150

const NO_SE_ARMO = 'No se pudo armar el collage.'
const CUADRADO: Medidas = { ancho: 1080, alto: 1080 }

export function medidasDelCollage(formato: FormatoDelCollage): Medidas {
  const de = FORMATOS_DE_ARTE.find((f) => f.clave === formato)
  return de?.ancho != null && de.alto != null ? { ancho: de.ancho, alto: de.alto } : CUADRADO
}

type Armado = { png: Blob; url: string }

const esperar = (ms: number, senal: AbortSignal) =>
  new Promise<void>((listo) => {
    const reloj = setTimeout(listo, ms)
    senal.addEventListener(
      'abort',
      () => {
        clearTimeout(reloj)
        listo()
      },
      { once: true },
    )
  })

async function armar(
  fotos: readonly Blob[],
  formato: Medidas,
  senal: AbortSignal,
): Promise<Resultado<Armado>> {
  await esperar(ESPERA_DEL_COLLAGE_MS, senal)
  const acomodo = acomodoDelCollage(fotos.length, formato)
  if (senal.aborted || acomodo === null) return fallo('inesperado', NO_SE_ARMO)
  try {
    const png = await armarElCollage(fotos, celdasDelCollage(acomodo, formato), formato)
    return ok({ png, url: URL.createObjectURL(png) })
  } catch {
    return fallo('inesperado', NO_SE_ARMO)
  }
}

type Entrada = {
  activo: boolean
  // Las marcadas ya bajadas, en el orden en que se marcaron; `marcadas`, cuántas hay (bajadas o no).
  listas: readonly FotoBajada[]
  marcadas: number
  formato: FormatoDelCollage
}

// El collage de las marcadas, armado en el navegador con un debounce de 150 ms al cambiar las marcadas o el formato: el PNG queda listo antes
// del toque (el menú del sistema pierde el gesto tras un `await`). Se arma cuando todas las marcadas bajaron y hay al menos dos; con una
// cantidad sin acomodo propio usa la menor cercana y lo avisa.
export function useCollage({ activo, listas, marcadas, formato }: Entrada) {
  const medidas = medidasDelCollage(formato)
  const acomodo = acomodoDelCollage(listas.length, medidas)
  const usadas = acomodo === null ? [] : listas.slice(0, acomodo.usa)
  const completas = listas.length === marcadas
  const clave =
    activo && acomodo !== null && completas
      ? `${formato}:${usadas.map((f) => f.foto.id).join(',')}`
      : null
  const { parte, reintentar } = useParteDeCompartir(
    (senal) =>
      armar(
        usadas.map((f) => f.blob),
        medidas,
        senal,
      ),
    clave,
    (armado) => {
      URL.revokeObjectURL(armado.url)
    },
  )
  const lamina: Lamina =
    parte.estado === 'listo'
      ? { estado: 'listo', paginas: [parte.dato.url], medidas }
      : parte.estado === 'error'
        ? { estado: 'error', reintentar }
        : { estado: 'leyendo' }
  return {
    lamina,
    png: parte.estado === 'listo' ? parte.dato.png : null,
    estado: parte.estado === 'listo' || parte.estado === 'error' ? parte.estado : 'leyendo',
    aviso: acomodo !== null && acomodo.usa < listas.length ? avisoDelCollage(acomodo.usa) : null,
  } as const
}
