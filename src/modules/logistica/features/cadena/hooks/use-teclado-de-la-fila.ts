'use client'

import { useEffect, type FocusEvent, type KeyboardEvent, type RefObject } from 'react'
import { corrimientoParaVer, destinoEnLaFila } from '../fila'

// Lo que dejan libre las flechas ‹ › a cada lado al traer una pastilla a la vista.
const MARGEN_DE_LAS_FLECHAS = 40

const pastillasDe = (fila: HTMLElement) => [...fila.querySelectorAll<HTMLElement>('a[data-fase]')]

// Mueve sólo la fila, nunca la página (`scrollIntoView` movería las dos).
function traerALaVista(fila: HTMLElement, pastilla: Element) {
  fila.scrollLeft += corrimientoParaVer(
    fila.getBoundingClientRect(),
    pastilla.getBoundingClientRect(),
    MARGEN_DE_LAS_FLECHAS,
  )
}

// El teclado de la fila de la cadena (un solo Tab entra; ← → Inicio y Fin recorren; Enter es el del enlace) y, al entrar, a la vista la primera fase con vehículos.
export function useTecladoDeLaFila(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const fila = ref.current
    // Al volver a la pantalla, la que se dejó; la primera vez es la primera con vehículos.
    const pastilla = fila?.querySelector('[tabindex="0"]') ?? fila?.querySelector('[data-primera]')
    if (fila && pastilla) traerALaVista(fila, pastilla)
  }, [ref])

  const onKeyDown = (evento: KeyboardEvent<HTMLElement>) => {
    // Con Alt o Ctrl las flechas son del navegador (atrás y adelante).
    if (evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return
    const pastillas = pastillasDe(evento.currentTarget)
    const actual = pastillas.findIndex((pastilla) => pastilla === evento.target)
    if (actual < 0) return
    const destino = destinoEnLaFila(evento.key, actual, pastillas.length)
    if (destino === null) return
    evento.preventDefault()
    pastillas[destino]?.focus({ preventScroll: true })
  }

  // La pastilla enfocada pasa a ser la del Tab.
  const onFocus = (evento: FocusEvent<HTMLElement>) => {
    const enfocada: Element = evento.target
    if (!enfocada.matches('a[data-fase]')) return
    for (const pastilla of pastillasDe(evento.currentTarget)) {
      pastilla.tabIndex = pastilla === enfocada ? 0 : -1
    }
    // Sólo con el teclado: mover la fila al apretar el ratón le sacaría la pastilla de debajo antes del clic.
    if (enfocada.matches(':focus-visible')) traerALaVista(evento.currentTarget, enfocada)
  }

  return { onKeyDown, onFocus }
}
