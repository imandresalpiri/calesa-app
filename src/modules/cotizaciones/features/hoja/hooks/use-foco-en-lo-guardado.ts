'use client'

import { useEffect, useRef } from 'react'

// Lo guardado reemplaza a la hoja, y el foco que tenía (una celda, Ctrl+S) se pierde con ella: se le da al título de lo guardado, sólo si no quedó en ninguna parte. Así el
// teclado sigue desde ahí («Cotizar otra», «Abrir la cotización», «Descargar PDF») y no pasa antes por la tarjeta del vehículo, que queda arriba.
export function useFocoEnLoGuardado() {
  const titulo = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const activo = document.activeElement
    if (activo === null || activo === document.body) titulo.current?.focus({ preventScroll: true })
  }, [])
  return titulo
}
