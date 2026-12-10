'use client'

import type { ReactNode } from 'react'
import { cn } from 'cn'
import { Button } from '../button'
import { Skeleton } from '../skeleton'
import { FotoEnGrande } from './carrusel-en-el-lugar'
import { useCarrusel, type PedidoDelCarrusel } from './use-carrusel'
import { VisorDeImagenes } from './visor-de-imagenes'

type Props = PedidoDelCarrusel & {
  // Lo que se dibuja en el marco cuando no hay fotos.
  vacio: ReactNode
  // La caja de la foto (proporción, fondo, borde): mide lo mismo en cualquier estado.
  className?: string
}

const MARCO = 'relative block min-w-0 overflow-hidden'

// La foto grande con sus flechas y el «3 de 12», y tocarla abre el visor en esa foto (`?visor=<clave>&foto=n`). Las fotos se piden al montarse, una
// sola vez. Sirve dentro de un modal: el visor se dibuja en su árbol, así Esc y «atrás» cierran sólo el visor. Sin portada no pide nada.
export function FotosConVisor({ vacio, className, ...pedido }: Props) {
  const c = useCarrusel(pedido, { alMontar: true })
  const marco = cn(MARCO, className)
  if (pedido.portada === null || c.imagenes?.length === 0) {
    return <div className={cn(marco, 'grid place-items-center')}>{vacio}</div>
  }
  if (c.estado.estado === 'fallo') {
    return (
      <div
        role="alert"
        className={cn(marco, 'grid place-content-center justify-items-center gap-2 p-4')}
      >
        <p className="text-center text-(length:--text-sm) text-(--color-ink)">
          No se pudieron cargar las fotos.
        </p>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 md:min-h-9"
          onClick={c.visor.alReintentar}
        >
          Reintentar
        </Button>
      </div>
    )
  }
  if (c.imagenes === null) {
    return <Skeleton aria-label="Cargando las fotos" className={marco} />
  }
  return (
    <>
      <FotoEnGrande
        fotos={c.imagenes}
        actual={c.indice}
        alIr={c.irA}
        titulo={pedido.titulo}
        className={marco}
        sobre={
          // Va después de las flechas en el DOM y por debajo de ellas (`z-0` contra su `z-10`).
          <button
            type="button"
            aria-haspopup="dialog"
            aria-label={`Ver la foto ${String(c.indice + 1)} de ${pedido.titulo} en grande`}
            className="absolute inset-0 z-0 block size-full cursor-zoom-in"
            onClick={c.abrir}
          />
        }
      />
      {c.montarVisor ? <VisorDeImagenes titulo={pedido.titulo} {...c.visor} /> : null}
    </>
  )
}
