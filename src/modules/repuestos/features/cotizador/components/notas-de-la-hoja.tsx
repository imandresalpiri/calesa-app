'use client'

import { Textarea } from '@/shared/ui/textarea'
import { LARGO_DE_LAS_NOTAS } from '../../../entities/cotizador/hoja-editable'

type Props = {
  notas: string
  error: string | undefined
  deshabilitado: boolean
  alCambiar: (notas: string) => void
}

// Las notas de una cotización en borrador: alto fijo, y el error con su línea reservada (aparece sin mover nada).
export function NotasDeLaHoja({ notas, error, deshabilitado, alCambiar }: Props) {
  return (
    <div className="grid gap-1">
      <Textarea
        id="cotizacion-notas"
        aria-label="Notas"
        value={notas}
        maxLength={LARGO_DE_LAS_NOTAS}
        disabled={deshabilitado}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'cotizacion-notas-error' : undefined}
        className="field-sizing-fixed h-20 resize-none"
        onChange={(evento) => {
          alCambiar(evento.target.value)
        }}
      />
      <p
        id="cotizacion-notas-error"
        className="min-h-5 text-(length:--text-sm) text-(--color-peligro-ink)"
      >
        {error}
      </p>
    </div>
  )
}
