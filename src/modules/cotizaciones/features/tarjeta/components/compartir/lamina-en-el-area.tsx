'use client'

import Image from 'next/image'
import type { Lamina } from '../../hooks/use-arte-elegido'
import { RecuadroDeLaImagen } from '../imagen/recuadro-de-la-imagen'
import { ErrorConReintentar } from './error-con-reintentar'

const NO_SE_ARMO = 'No se pudo armar la imagen.'
// La tarjeta de la cotización: 960 × 512.
const DE_LA_TARJETA = { ancho: 960, alto: 512 }
const NADA = () => {}

type Props = {
  lamina: Lamina
  // El texto alternativo de cada página («Imagen de la cotización n.º 12», «Página 2 del PDF…»).
  alt: (pagina: number) => string
  // La salida si falla una plantilla de arte: la tarjeta o el PDF de la cotización.
  otra?: { etiqueta: string; alHacer: () => void } | undefined
}

// Lo que se ve dentro del área: mientras se arma, «Preparando la imagen…»; si falla, «No se pudo armar la imagen.» con «Reintentar» (y, con una
// plantilla de arte, la tarjeta); lista, la imagen contenida en la caja o, con varias páginas (el PDF), una debajo de otra. Con el Modo Live se
// ve la variante sin moneda; `data-imagen-moneda` deja que el CSS de `globals.css` nunca muestre una con moneda en Live. Las imágenes son
// blobs armados ahora: el optimizador no las toca (`unoptimized`).
export function LaminaEnElArea({ lamina, alt, otra }: Props) {
  if (lamina.estado === 'leyendo') {
    return <RecuadroDeLaImagen total={null} fallo={false} alReintentar={NADA} />
  }
  if (lamina.estado === 'error') {
    return (
      <ErrorConReintentar
        enElArea
        titulo={NO_SE_ARMO}
        mensaje={NO_SE_ARMO}
        alReintentar={lamina.reintentar}
        otra={otra}
      />
    )
  }
  if (lamina.paginas.length === 1) {
    const [url = ''] = lamina.paginas
    return (
      <Image
        data-compartir-imagen=""
        data-imagen-moneda={lamina.moneda}
        src={url}
        alt={alt(1)}
        fill
        unoptimized
        sizes="(min-width: 56rem) 54rem, 100vw"
        className="object-contain p-2"
      />
    )
  }
  const medidas = lamina.medidas ?? DE_LA_TARJETA
  return (
    <ol className="grid content-start gap-3 p-3">
      {lamina.paginas.map((url, i) => (
        <li key={url} className="min-w-0">
          <Image
            data-compartir-imagen=""
            data-imagen-moneda={lamina.moneda}
            src={url}
            alt={alt(i + 1)}
            width={medidas.ancho}
            height={medidas.alto}
            unoptimized
            className="mx-auto block h-auto w-full rounded-(--radius-sm) shadow"
          />
        </li>
      ))}
    </ol>
  )
}
