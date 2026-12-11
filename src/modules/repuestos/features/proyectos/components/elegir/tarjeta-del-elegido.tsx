'use client'

import type { ReactNode, Ref } from 'react'
import { Button } from '@/shared/ui/button'
import { NO_SE_PUDO_CARGAR } from '@/shared/ui/lista-para-elegir/estado-de-la-lista'

type Props = {
  etiqueta: string
  titulo: string
  // La miniatura, si lo elegido tiene foto.
  foto?: ReactNode
  // Las líneas de apoyo; su lugar queda reservado mientras llegan.
  detalle: ReactNode
  // Presente si el detalle no se pudo leer: en su lugar lo dice, con «Reintentar».
  reintentar: (() => void) | null
  error?: string
  disabled: boolean
  elige?: string
  cambiar: Ref<HTMLButtonElement>
  alCambiar: () => void
}

// Lo elegido de una lista, en una tarjeta compacta con «Cambiar».
export function TarjetaDelElegido({ cambiar, ...props }: Props) {
  return (
    <div className="grid gap-1.5">
      <span className="text-sm leading-none font-medium text-(--color-ink)">{props.etiqueta}</span>
      <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-(--radius-md) border border-(--color-primario) bg-(--color-primario-soft) p-2">
        {props.foto}
        <div className="grid min-h-11 min-w-0 flex-1 basis-40 content-center gap-0.5">
          <span className="font-medium break-words" data-elegido="">
            {props.titulo}
          </span>
          <div className="grid gap-0.5 text-(length:--text-sm) break-words text-(--color-ink-soft)">
            {props.reintentar ? (
              <span role="alert" className="flex flex-wrap items-center gap-x-2">
                <span className="text-(--color-peligro-ink)">{NO_SE_PUDO_CARGAR}</span>
                <Button
                  type="button"
                  variant="link"
                  className="min-h-11 px-0"
                  onClick={props.reintentar}
                >
                  Reintentar
                </Button>
              </span>
            ) : (
              props.detalle
            )}
          </div>
        </div>
        <Button
          ref={cambiar}
          type="button"
          variant="outline"
          className="min-h-11 bg-(--color-surface) md:min-h-9"
          disabled={props.disabled}
          data-elige={props.elige}
          aria-label={`Cambiar ${props.etiqueta.toLocaleLowerCase('es')}`}
          onClick={props.alCambiar}
        >
          Cambiar
        </Button>
      </div>
      {props.error ? (
        <p className="text-(length:--text-sm) text-(--color-peligro-ink)">{props.error}</p>
      ) : null}
    </div>
  )
}
