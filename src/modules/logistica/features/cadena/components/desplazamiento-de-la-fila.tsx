'use client'

import { useRef, type ReactNode } from 'react'
import { PistaDeDesborde } from '@/shared/ui/pista-de-desborde'
import { useDesborde } from '@/shared/ui/use-desborde'
import { useRuedaDeLado } from '../hooks/use-rueda-de-lado'
import { useTecladoDeLaFila } from '../hooks/use-teclado-de-la-fila'
import { CAJA_DE_LA_FILA } from './caja-de-la-fila'
import { FlechasDeLaFila } from './flechas-de-la-fila'

type Props = {
  etiqueta: string
  // Sin enlaces (Modo Live), lo que recibe el Tab es la fila misma, para desplazarla con el teclado.
  conEnlaces: boolean
  // Una línea a la derecha de las pastillas, dentro del mismo alto (en el celular, hasta dos renglones).
  pie: string | null
  // Un `<li>` por fase.
  children: ReactNode
}

// Lo que se mueve de la fila de la cadena: la rueda, las flechas ‹ › y el teclado. Con el dedo se desliza solo. No pide nada al desplazar.
export function DesplazamientoDeLaFila({ etiqueta, conEnlaces, pie, children }: Props) {
  const fila = useRef<HTMLOListElement>(null)
  const desborde = useDesborde(fila)
  const teclado = useTecladoDeLaFila(fila)
  useRuedaDeLado(fila)

  const mover = (sentido: -1 | 1) => {
    const el = fila.current
    if (el === null) return
    const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({
      left: sentido * el.clientWidth * 0.8,
      behavior: sinMovimiento ? 'auto' : 'smooth',
    })
  }

  return (
    <div className={CAJA_DE_LA_FILA}>
      <div className="relative h-full min-w-0 flex-1">
        <ol
          ref={fila}
          aria-label={etiqueta}
          tabIndex={conEnlaces ? undefined : 0}
          {...teclado}
          className="flex h-full [scrollbar-width:thin] items-center overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-(--radius-card) p-0.5 outline-none focus-visible:shadow-(--shadow-focus)"
        >
          {children}
        </ol>
        <PistaDeDesborde {...desborde} />
        <FlechasDeLaFila {...desborde} mover={mover} />
      </div>
      {pie !== null ? (
        <p
          title={pie}
          className="line-clamp-2 max-w-[45%] shrink-0 pl-3 text-(length:--text-xs) leading-tight text-(--color-ink-soft)"
        >
          {pie}
        </p>
      ) : null}
    </div>
  )
}
