'use client'

import { Button } from '@/shared/ui/button'
import { PieConSalida } from '@/shared/ui/pie-con-salida'
import { textoDeAgregar } from '../../../entities/aduana/para-elegir'

type Props = {
  elegidos: number
  // Por qué «Agregar» está apagado (nulo = agrega).
  motivo: string | null
  enCurso: boolean
  // Otra persona cambió la declaración: primero «Recargar».
  detenido: boolean
  alCancelar: () => void
  alAgregar: () => void
}

export function PieParaElegir(props: Props) {
  return (
    <PieConSalida className="grid gap-2 border-t border-(--color-line) pt-2">
      <p
        id="motivo-para-agregar"
        className="min-h-5 text-(length:--text-sm) text-(--color-ink-soft)"
      >
        {props.motivo}
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" className="h-11 md:h-9" onClick={props.alCancelar}>
          Cancelar
        </Button>
        <Button
          type="button"
          className="h-11 md:h-9"
          aria-describedby="motivo-para-agregar"
          disabled={props.motivo !== null || props.enCurso || props.detenido}
          onClick={props.alAgregar}
        >
          {props.enCurso ? 'Agregando…' : textoDeAgregar(props.elegidos)}
        </Button>
      </div>
    </PieConSalida>
  )
}
