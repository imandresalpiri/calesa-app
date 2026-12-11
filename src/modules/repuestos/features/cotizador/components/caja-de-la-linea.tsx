'use client'

import { Monto } from '@/shared/ui/monto'
import { SIN_CAJA } from '../../../entities/cotizador/hoja-editable'

type Props = {
  lineaId: string
  valor: string | null
  cajas: readonly string[]
  moneda: string
  // La línea tiene un error en la caja: lo dice la fila de la línea, y acá se marca el campo.
  invalida: boolean
  deshabilitada: boolean
  alCambiar: (id: string, campo: 'caja', valor: string | null) => void
}

const SIN_ELEGIR = ''

// La caja de una línea: una de las del snapshot, «Sin caja» (0) o sin elegir (una línea nueva nace sin caja y queda sin total). Un `<option>` no admite
// `<Monto>`: las opciones se llaman «Caja N» y la elegida se dibuja al lado con `<Monto>` (así ninguna cifra se ve antes de hidratar con el Modo Live
// encendido). Una sola línea de alto fijo: la celda de la columna «Caja».
export function CajaDeLaLinea({
  lineaId,
  valor,
  cajas,
  moneda,
  invalida,
  deshabilitada,
  alCambiar,
}: Props) {
  const conocida = valor === null || valor === SIN_CAJA || cajas.includes(valor)
  const elegida = valor !== null && valor !== SIN_CAJA
  return (
    <div className="flex min-w-0 items-center gap-2 text-(length:--text-sm)">
      <select
        id={`${lineaId}-caja`}
        aria-label="Caja"
        value={valor ?? SIN_ELEGIR}
        disabled={deshabilitada}
        aria-invalid={invalida ? true : undefined}
        className="h-8 w-[6.25rem] shrink-0 rounded-lg border border-(--color-line-strong) bg-(--color-surface) px-1.5 text-(--color-ink) outline-none focus-visible:shadow-(--shadow-focus) disabled:opacity-50 aria-invalid:border-(--color-peligro)"
        onChange={(evento) => {
          alCambiar(
            lineaId,
            'caja',
            evento.target.value === SIN_ELEGIR ? null : evento.target.value,
          )
        }}
      >
        <option value={SIN_ELEGIR}>Elige una caja</option>
        <option value={SIN_CAJA}>Sin caja</option>
        {cajas.map((monto, i) => (
          <option key={monto} value={monto}>
            Caja {String(i + 1)}
          </option>
        ))}
        {conocida ? null : <option value={valor}>Caja guardada</option>}
      </select>
      <span className="min-w-0 flex-1 text-right tabular-nums">
        {elegida ? <Monto valor={Number(valor)} moneda={moneda} /> : null}
      </span>
    </div>
  )
}
