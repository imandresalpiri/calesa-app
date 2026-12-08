'use client'

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/utils'
import { PistaDeDesborde } from '@/shared/ui/pista-de-desborde'
import { useDesborde } from '@/shared/ui/use-desborde'

type Props = {
  opciones: readonly string[]
  marcada: string | null
  guardando?: boolean
  // Sin él, la fila es de sólo lectura: las mismas casillas, sin botones.
  alElegir?: (opcion: string) => void
}

// El ancho de la pista de desborde (`w-8`): lo que queda debajo del degradado no cuenta como a la vista. Va con el `scroll-px-8` de la fila.
const PISTA = 32

// Deja a la vista una casilla moviendo sólo la fila (`scrollIntoView` movería también el panel y la página). La alinea a su `snap`.
function traerALaVista(fila: HTMLElement, casilla: HTMLElement): void {
  const inicio = casilla.offsetLeft
  const fin = inicio + casilla.offsetWidth
  if (inicio < fila.scrollLeft + PISTA || fin > fila.scrollLeft + fila.clientWidth - PISTA) {
    fila.scrollLeft = inicio - PISTA
  }
}

const CASILLA =
  'flex min-h-11 max-w-full shrink-0 snap-start items-center rounded-(--radius-md) border border-(--color-line) bg-(--color-surface) px-3 text-left text-(length:--text-sm) break-all text-(--color-ink) md:min-h-9'

// Las opciones de un dato en una sola fila que se desplaza a lo ancho, con la marcada a la vista al abrir. El grupo es una sola parada de Tab: las
// flechas, Inicio y Fin recorren las casillas, y Enter o Espacio eligen (elegir guarda y cierra el panel: una flecha no puede hacerlo).
export function FilaDeOpciones({ opciones, marcada, guardando = false, alElegir }: Props) {
  const fila = useRef<HTMLDivElement>(null)
  const desborde = useDesborde(fila)
  const [enfocada, setEnfocada] = useState<number | null>(null)
  const deLaMarcada = marcada === null ? -1 : opciones.indexOf(marcada)
  const deTab = enfocada ?? Math.max(deLaMarcada, 0)

  useLayoutEffect(() => {
    const barra = fila.current
    const casilla = barra?.children[deLaMarcada]
    if (barra && casilla instanceof HTMLElement) traerALaVista(barra, casilla)
  }, [deLaMarcada])

  function alTeclear(evento: KeyboardEvent<HTMLButtonElement>, indice: number): void {
    const total = opciones.length
    const destino = {
      ArrowLeft: (indice - 1 + total) % total,
      ArrowRight: (indice + 1) % total,
      Home: 0,
      End: total - 1,
    }[evento.key]
    const barra = fila.current
    const casilla = destino === undefined ? undefined : barra?.children[destino]
    if (!barra || !(casilla instanceof HTMLElement)) return
    evento.preventDefault()
    casilla.focus({ preventScroll: true })
    traerALaVista(barra, casilla)
  }

  return (
    <div className="relative min-w-0">
      {/* `p-1` y `-m-1`: el aro del foco no queda cortado por lo que se desplaza. */}
      <div
        ref={fila}
        data-fila-de-opciones
        className="relative -m-1 flex min-w-0 snap-x scroll-px-8 [scrollbar-width:thin] gap-2 overflow-x-auto overscroll-x-contain p-1"
      >
        {opciones.map((opcion, indice) =>
          alElegir ? (
            <button
              key={opcion}
              type="button"
              aria-pressed={opcion === marcada}
              tabIndex={indice === deTab ? 0 : -1}
              disabled={guardando}
              onFocus={() => {
                setEnfocada(indice)
              }}
              onKeyDown={(evento) => {
                alTeclear(evento, indice)
              }}
              onClick={() => {
                alElegir(opcion)
              }}
              className={cn(
                CASILLA,
                'transition hover:bg-(--color-surface-3) focus-visible:shadow-(--shadow-focus) focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-70 aria-pressed:border-(--color-primario) aria-pressed:bg-(--color-primario-soft) aria-pressed:font-medium',
              )}
            >
              {opcion}
            </button>
          ) : (
            <span
              key={opcion}
              data-marcada={opcion === marcada}
              className={cn(
                CASILLA,
                'data-[marcada=true]:border-(--color-primario) data-[marcada=true]:bg-(--color-primario-soft) data-[marcada=true]:font-medium',
              )}
            >
              {opcion}
            </span>
          ),
        )}
      </div>
      <PistaDeDesborde {...desborde} fondo="tarjeta" />
    </div>
  )
}
