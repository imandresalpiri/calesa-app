'use client'

import type { ReactNode, RefObject } from 'react'
import { cn } from 'cn'
import { useBarraPegajosa } from './use-barra-pegajosa'

type Props = {
  // La raíz del listado, donde se publica cuánto ocupa la barra pegada.
  listado: RefObject<HTMLElement | null>
  // La barra misma: «Volver arriba» deja el foco acá.
  barra: RefObject<HTMLDivElement | null>
  children: ReactNode
}

// La barra pegajosa de un listado (`docs/GLOSARIO.md`): la barra (filtros, búsqueda, «Vista y opciones», «Nuevo») y los chips quedan pegados
// debajo de la barra superior mientras la página se desplaza, con el fondo del papel. Los márgenes negativos compensan el relleno: en su
// lugar no mueve nada.
export function BarraPegajosa({ listado, barra, children }: Props) {
  const pegada = useBarraPegajosa(listado, barra)
  return (
    <div
      ref={barra}
      role="group"
      aria-label="Barra del listado"
      tabIndex={-1}
      data-barra-pegajosa={pegada ? 'si' : 'no'}
      className={cn(
        // Sin esquinas redondeadas salvo con el foco: por una esquina se vería lo que pasa por debajo.
        '-mx-1 -my-2 grid grid-cols-[minmax(0,1fr)] gap-3 bg-(--color-paper) px-1 py-2 outline-none focus-visible:rounded-(--radius-md) focus-visible:shadow-(--shadow-focus)',
        pegada && 'sticky top-[calc(var(--alto-de-la-barra)+var(--alto-del-aviso,0px))] z-20',
      )}
    >
      {children}
    </div>
  )
}
