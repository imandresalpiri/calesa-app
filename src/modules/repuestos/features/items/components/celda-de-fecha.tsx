'use client'

import { useId, useRef, useState } from 'react'
import { formatearFecha } from '@/shared/lib/fechas'
import { cn } from 'cn'

type Props = {
  // Su nombre accesible: «Fecha de pedido del ítem Faro».
  etiqueta: string
  columna: string
  // `AAAA-MM-DD`; nulo = sin fecha.
  valor: string | null
  editable: boolean
  error?: string | undefined
  alGuardar: (valor: string | null) => Promise<void>
}

const CAJA =
  'h-11 w-full min-w-36 rounded-lg border border-(--color-line-strong) bg-(--color-surface) px-2 text-(length:--text-base) text-(--color-ink) outline-none md:h-9 md:text-(length:--text-sm) focus-visible:shadow-(--shadow-focus) aria-invalid:border-(--color-peligro)'

// Una celda de fecha de la hoja (`date`, sin hora): un `<input type="date">` que guarda al pulsar Enter o al salir si cambió (una fecha a medio escribir no es una fecha: no guarda); Esc vuelve a
// lo guardado. Vaciarla deja el ítem sin fecha. Sin permiso o con el proyecto cerrado, texto plano.
export function CeldaDeFecha({ etiqueta, columna, valor, editable, error, alGuardar }: Props) {
  const idDelError = useId()
  const [borrador, setBorrador] = useState(valor ?? '')
  const [vista, setVista] = useState(valor)
  const enVuelo = useRef(false)
  if (vista !== valor) {
    setVista(valor)
    setBorrador(valor ?? '')
  }
  if (!editable) {
    return valor ? (
      <span className="whitespace-nowrap tabular-nums">{formatearFecha(valor)}</span>
    ) : (
      <span className="text-(--color-ink-faint)">—</span>
    )
  }

  function confirmar() {
    if (enVuelo.current || borrador === (valor ?? '')) return
    enVuelo.current = true
    void alGuardar(borrador === '' ? null : borrador).finally(() => {
      enVuelo.current = false
    })
  }

  return (
    <div className="grid min-w-0 gap-1">
      <input
        type="date"
        aria-label={etiqueta}
        data-celda={columna}
        value={borrador}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? idDelError : undefined}
        className={cn(CAJA)}
        onChange={(evento) => {
          setBorrador(evento.target.value)
        }}
        onBlur={confirmar}
        onKeyDown={(evento) => {
          if (evento.key === 'Enter') {
            evento.preventDefault()
            confirmar()
          } else if (evento.key === 'Escape' && borrador !== (valor ?? '')) {
            evento.stopPropagation()
            setBorrador(valor ?? '')
          }
        }}
      />
      {error ? (
        <p
          id={idDelError}
          role="alert"
          className="text-(length:--text-sm) text-(--color-peligro-ink)"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}
