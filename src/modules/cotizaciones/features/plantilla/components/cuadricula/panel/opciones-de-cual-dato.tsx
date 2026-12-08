'use client'

import { useId } from 'react'

export type CualDato = 'uno' | 'respaldo' | 'condiciones'

const OPCIONES: readonly { valor: CualDato; texto: string; ejemplo: string }[] = [
  { valor: 'uno', texto: 'Uno', ejemplo: 'Ej.: siempre el total.' },
  {
    valor: 'respaldo',
    texto: 'El primero con valor',
    ejemplo: 'Ej.: el precio final; si falta, el estimado.',
  },
  {
    valor: 'condiciones',
    texto: 'Según condiciones',
    ejemplo: 'Ej.: si vale 0, «Gratis»; si no, el monto.',
  },
]

// «Cuál dato»: las tres formas, una debajo de otra, cada una con su ejemplo en una línea (`radiogroup`; el nombre de cada opción es su título y el ejemplo la describe).
export function OpcionesDeCualDato({
  valor,
  alElegir,
}: {
  valor: CualDato
  alElegir: (valor: CualDato) => void
}) {
  const id = useId()
  return (
    <div role="radiogroup" aria-label="Cuál dato" className="grid min-w-0 gap-1">
      {OPCIONES.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="radio"
          aria-checked={valor === o.valor}
          aria-labelledby={`${id}-${o.valor}`}
          aria-describedby={`${id}-${o.valor}-ejemplo`}
          onClick={() => {
            alElegir(o.valor)
          }}
          className="grid min-h-11 min-w-0 rounded-(--radius-md) border border-(--color-line) px-3 py-1.5 text-left outline-none hover:bg-(--color-surface-2) focus-visible:shadow-(--shadow-focus) disabled:opacity-50 aria-checked:border-(--color-primario) aria-checked:bg-(--color-primario-soft)"
        >
          <span id={`${id}-${o.valor}`} className="text-(length:--text-sm) font-medium">
            {o.texto}
          </span>
          <span
            id={`${id}-${o.valor}-ejemplo`}
            className="text-(length:--text-xs) text-(--color-ink-soft)"
          >
            {o.ejemplo}
          </span>
        </button>
      ))}
    </div>
  )
}
