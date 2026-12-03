'use client'

import { ArrowUpIcon } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { cn } from 'cn'

// El lugar de lo que flota abajo a la derecha (`<Flotantes>` del marco).
const LUGAR = '[data-flotantes]'

function alMoverLaPagina(avisar: () => void) {
  window.addEventListener('scroll', avisar, { passive: true })
  window.addEventListener('resize', avisar)
  return () => {
    window.removeEventListener('scroll', avisar)
    window.removeEventListener('resize', avisar)
  }
}

// Ya se bajó una pantalla o más.
const bajoUnaPantalla = () => window.scrollY >= window.innerHeight

// Los flotantes del marco. Al ocultarse la pantalla (la que quedó atrás) se sueltan los efectos y el botón sale de ahí.
function useLugarDeLosFlotantes(): Element | null {
  const [lugar, setLugar] = useState<Element | null>(null)
  useEffect(() => {
    const cuadro = requestAnimationFrame(() => setLugar(document.querySelector(LUGAR)))
    return () => {
      cancelAnimationFrame(cuadro)
      setLugar(null)
    }
  }, [])
  return lugar
}

function volver(destino: HTMLElement | null) {
  destino?.focus({ preventScroll: true })
  const sinAnimar = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: sinAnimar ? 'instant' : 'smooth' })
}

// «Volver arriba» (`docs/GLOSARIO.md`): aparece tras bajar una pantalla, lleva al inicio y deja el foco en `destino`. Va con los flotantes
// del marco, a la izquierda del chat: su lugar queda reservado (invisible hasta entonces), así ninguna barra de abajo queda tapada ni cambia
// de ancho al aparecer.
export function VolverArriba({ destino }: { destino: RefObject<HTMLElement | null> }) {
  const lugar = useLugarDeLosFlotantes()
  const aLaVista = useSyncExternalStore(alMoverLaPagina, bajoUnaPantalla, () => false)
  if (!lugar) {
    return null
  }
  return createPortal(
    <button
      type="button"
      aria-label="Volver arriba"
      title="Volver arriba"
      onClick={() => volver(destino.current)}
      className={cn(
        'order-first inline-flex size-[44px] shrink-0 items-center justify-center rounded-full border border-(--color-line-strong) bg-(--color-surface) text-(--color-ink) shadow-(--shadow-md) outline-none hover:bg-(--color-surface-3) focus-visible:shadow-(--shadow-focus)',
        !aLaVista && 'invisible',
      )}
    >
      <ArrowUpIcon aria-hidden className="size-5" />
    </button>,
    lugar,
  )
}
