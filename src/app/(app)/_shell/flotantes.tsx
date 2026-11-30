'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { CopiarElEnlaceDeLaPagina } from '@/shared/ui/copiar-el-enlace-de-la-pagina'

// Lo que se deja entre una barra de abajo y los botones flotantes.
const AIRE = 8

// Las dos medidas que publica `<Flotantes>` en `<html>` (las lee `deja-libre-lo-flotante`, `src/app/globals.css`): lo que ocupan los flotantes
// desde el borde derecho y desde el de abajo de la pantalla, con su margen y un aire. 0 cuando no se ven (el Modo Live, `display: none`).
export const VARIABLE_RESERVA_DERECHA = '--reserva-flotante-derecha'
export const VARIABLE_RESERVA_ABAJO = '--reserva-flotante-abajo'

function usePublicarLaReserva(flotantes: React.RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    const elemento = flotantes.current
    if (!elemento) {
      return
    }
    const raiz = document.documentElement
    let cuadro = 0
    const medir = () => {
      cuadro = 0
      const caja = elemento.getBoundingClientRect()
      const visible = elemento.getClientRects().length > 0 && caja.width > 0
      const derecha = visible ? Math.ceil(raiz.clientWidth - caja.left + AIRE) : 0
      const abajo = visible ? Math.ceil(raiz.clientHeight - caja.top + AIRE) : 0
      raiz.style.setProperty(VARIABLE_RESERVA_DERECHA, `${String(derecha)}px`)
      raiz.style.setProperty(VARIABLE_RESERVA_ABAJO, `${String(abajo)}px`)
    }
    const programar = () => {
      if (cuadro === 0) {
        cuadro = requestAnimationFrame(medir)
      }
    }
    // Crecen o se achican cuando llega o se va el botón del chat (`Flotantes` recibe lo que llega ya resuelto) o cambia el texto.
    const alto = new ResizeObserver(programar)
    alto.observe(elemento)
    window.addEventListener('resize', programar)
    medir()
    return () => {
      alto.disconnect()
      window.removeEventListener('resize', programar)
      cancelAnimationFrame(cuadro)
      raiz.style.removeProperty(VARIABLE_RESERVA_DERECHA)
      raiz.style.removeProperty(VARIABLE_RESERVA_ABAJO)
    }
  }, [flotantes])
}

// Lo que flota abajo a la derecha de toda pantalla, en una fila: «Copiar el enlace de esta página» (secundario, más chico) a la izquierda de lo que llega
// (el botón del chat). Donde el chat no está (`/chat`, sin permiso de chat) el de copiar queda solo en ese lugar. Por debajo de los modales (`z-40` contra `z-50`) y, en
// el celular, sobre la navegación de abajo (`bottom-20`). Publica lo que ocupa (`--reserva-flotante-derecha` y `--reserva-flotante-abajo`): toda barra o pie
// pegado abajo deja libre ese lugar (`deja-libre-lo-flotante`) y nunca queda debajo de los botones.
export function Flotantes({ children }: { children?: ReactNode }) {
  const flotantes = useRef<HTMLDivElement>(null)
  usePublicarLaReserva(flotantes)
  return (
    <div
      ref={flotantes}
      data-flotantes=""
      className="pointer-events-none fixed right-4 bottom-20 z-40 flex items-center gap-2 *:pointer-events-auto md:bottom-4"
    >
      <CopiarElEnlaceDeLaPagina />
      {children}
    </div>
  )
}
