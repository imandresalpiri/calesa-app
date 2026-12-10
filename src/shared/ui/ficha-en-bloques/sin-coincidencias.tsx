'use client'

import { Button } from '../button'

type Props = {
  termino: string
  alLimpiar: () => void
}

// El vacío por búsqueda de un bloque de una ficha: «Nada con «término»» y «Limpiar búsqueda» (vuelve a lo de siempre y deja la lupa abierta,
// con el foco en el campo). Del tamaño de una línea, como el vacío de cada bloque.
export function SinCoincidencias({ termino, alLimpiar }: Props) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
      <p className="min-w-0 text-(length:--text-sm) break-words text-(--color-ink-soft)">
        Nada con «{termino}»
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-h-11 md:min-h-8"
        onClick={alLimpiar}
      >
        Limpiar búsqueda
      </Button>
    </div>
  )
}
