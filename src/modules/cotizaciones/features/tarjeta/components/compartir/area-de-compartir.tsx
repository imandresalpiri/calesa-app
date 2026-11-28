'use client'

import type { ReactNode } from 'react'
import { cn } from 'cn'

// El alto de la caja: no depende de lo que tiene adentro.
export const ALTO_DEL_AREA = 'h-[clamp(14rem,50dvh,28rem)]'

// La caja de «Compartir la cotización» donde se ven la imagen, el texto y el PDF: a lo ancho del panel y de alto fijo, así nada salta al
// cambiar de vista, de plantilla de arte ni al cargar. Lo que no entra se desplaza por dentro (`desplazable`).
export function AreaDeCompartir({
  children,
  desplazable = false,
}: {
  children: ReactNode
  desplazable?: boolean
}) {
  return (
    <div
      data-area-de-compartir=""
      className={cn(
        'relative grid w-full min-w-0 rounded-(--radius-card) border border-(--color-line) bg-(--color-paper-dim)',
        ALTO_DEL_AREA,
        desplazable ? 'overflow-y-auto overscroll-contain' : 'overflow-hidden',
      )}
    >
      {children}
    </div>
  )
}
