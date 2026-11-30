'use client'

import { useLayoutEffect, useState, type RefObject } from 'react'

// El ancho del drawer del costado (`ancho="estrecho"`: 28 rem) y el aire entre él y el lienzo.
const REM_DEL_DRAWER = 28
const AIRE_EN_PX = 16

// Cuánto del lado derecho del editor tapa un drawer al costado (no modal) mientras está abierto, en px: lo que el lienzo deja libre para que ninguna pieza quede debajo.
// Mide dónde termina el editor contra donde empieza el drawer (el editor no siempre llega al borde de la ventana); sin drawer, 0 y el lienzo ocupa todo el ancho. Bajo
// 40 rem el drawer ocupa toda la pantalla y no se reserva nada (no hay lienzo que ver).
export function useReservaParaElDrawer(
  editor: RefObject<HTMLElement | null>,
  abierto: boolean,
): number {
  const [reserva, setReserva] = useState(0)
  useLayoutEffect(() => {
    const nodo = editor.current
    if (!abierto || nodo === null) return undefined
    const medir = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
      if (window.innerWidth < 40 * rem) {
        setReserva(0)
        return
      }
      const inicioDelDrawer = window.innerWidth - REM_DEL_DRAWER * rem
      setReserva(
        Math.max(0, Math.ceil(nodo.getBoundingClientRect().right - inicioDelDrawer + AIRE_EN_PX)),
      )
    }
    medir()
    window.addEventListener('resize', medir)
    return () => {
      window.removeEventListener('resize', medir)
    }
  }, [editor, abierto])
  return abierto ? reserva : 0
}
