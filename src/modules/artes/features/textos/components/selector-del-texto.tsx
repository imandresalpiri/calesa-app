'use client'

import { useId } from 'react'

export type TextoQueSeEdita = 'base' | 'portal'

type Props = {
  origen: string
  valor: TextoQueSeEdita
  alCambiar: (valor: TextoQueSeEdita) => void
}

// «Texto base de <origen> | Mensaje del portal»: un control segmentado de dos radios nativos (flechas, foco y lector de pantalla solos) del ancho
// del panel, con cada nombre cortado en una línea (completo en el `title`) y de alto fijo.
export function SelectorDelTexto({ origen, valor, alCambiar }: Props) {
  const grupo = useId()
  const opciones = [
    { valor: 'base', etiqueta: `Texto base de ${origen}` },
    { valor: 'portal', etiqueta: 'Mensaje del portal' },
  ] as const
  return (
    <fieldset className="grid min-w-0 gap-1">
      <legend className="sr-only">Texto que se edita</legend>
      <div className="grid grid-cols-2 gap-0.5 rounded-(--radius-md) bg-(--color-paper-dim) p-0.5">
        {opciones.map((opcion) => (
          <label key={opcion.valor} title={opcion.etiqueta} className="min-w-0 cursor-pointer">
            <input
              type="radio"
              name={grupo}
              value={opcion.valor}
              checked={valor === opcion.valor}
              className="peer sr-only"
              onChange={() => {
                alCambiar(opcion.valor)
              }}
            />
            <span className="flex min-h-11 items-center justify-center rounded-(--radius-sm) px-2 text-center text-(length:--text-xs) text-(--color-ink-soft) peer-checked:bg-(--color-surface) peer-checked:font-medium peer-checked:text-(--color-ink) peer-checked:shadow-(--shadow-sm) peer-focus-visible:shadow-(--shadow-focus) md:min-h-8">
              <span className="min-w-0 truncate">{opcion.etiqueta}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
