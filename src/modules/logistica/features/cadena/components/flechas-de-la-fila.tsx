import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import type { Desborde } from '@/shared/ui/use-desborde'

const FLECHA =
  'absolute top-1/2 z-10 hidden size-8 -translate-y-1/2 items-center justify-center rounded-full border border-(--color-line-strong) bg-(--color-surface) text-(--color-ink) shadow-sm hover:bg-(--color-surface-2) md:flex'

// Las flechas ‹ › de los extremos de la fila de la cadena: cada una sólo si hay más hacia su lado, centradas en el alto de la fila. Son del ratón (`tabIndex={-1}`): con el teclado se recorren las pastillas.
export function FlechasDeLaFila({
  izquierda,
  derecha,
  mover,
}: Desborde & { mover: (sentido: -1 | 1) => void }) {
  return (
    <>
      {izquierda ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Ver las fases anteriores"
          className={`${FLECHA} left-1`}
          onClick={() => {
            mover(-1)
          }}
        >
          <ChevronLeftIcon aria-hidden className="size-4" />
        </button>
      ) : null}
      {derecha ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Ver las fases siguientes"
          className={`${FLECHA} right-1`}
          onClick={() => {
            mover(1)
          }}
        >
          <ChevronRightIcon aria-hidden className="size-4" />
        </button>
      ) : null}
    </>
  )
}
