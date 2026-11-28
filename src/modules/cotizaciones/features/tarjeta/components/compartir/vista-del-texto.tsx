'use client'

import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { Textarea } from '@/shared/ui/textarea'
import { MOTIVO_LIVE_SIN_EDITAR } from '../../../../entities/tarjeta/compartir/motivos-del-boton'
import type { useTextoDelEnvio } from '../../hooks/use-texto-del-envio'
import type { ParteDeCompartir } from '../../hooks/use-parte-de-compartir'
import { ErrorConReintentar } from './error-con-reintentar'

export const ID_DEL_TEXTO = 'compartir-cotizacion-texto'
const ID_DEL_MOTIVO = 'compartir-cotizacion-texto-motivo'

type Props = {
  // La lectura de artes: trae el texto base del origen.
  arte: ParteDeCompartir<unknown>
  alReintentar: () => void
  texto: ReturnType<typeof useTextoDelEnvio>
  live: boolean
  // Mientras el asistente redacta, el campo queda con su esqueleto del mismo alto.
  redactando?: boolean
  // El asistente de IA, debajo del texto y dentro del área; recibe lo que va primero en su fila («Volver al texto base» o el motivo del Live).
  asistente?: (antes: ReactNode) => ReactNode
}

// «Ver el texto»: el texto base del origen armado con los datos de esta cotización, editable para este envío (no se guarda), con «Volver al
// texto base» y el asistente de IA debajo, todo dentro del área. Con el Modo Live se ve sin moneda y de sólo lectura a mano (lo que se copia
// sale completo; el asistente recibe y devuelve el completo).
export function VistaDelTexto({
  arte,
  alReintentar,
  texto,
  live,
  redactando = false,
  asistente,
}: Props) {
  if (arte.estado === 'error') {
    return (
      <ErrorConReintentar
        enElArea
        titulo="No se pudo leer el texto."
        mensaje="No se pudo leer el texto."
        alReintentar={alReintentar}
      />
    )
  }
  if (texto.visible === null) {
    return <Skeleton aria-busy="true" aria-label="Leyendo el texto" className="m-3" />
  }
  // «Volver al texto base», siempre a la vista (apagado hasta que cambia: que aparezca no achica el campo); con el Modo Live, también, porque el
  // asistente sigue cambiando el texto, y antes el motivo de por qué no se edita a mano.
  const antes = (
    <>
      {live ? (
        <p id={ID_DEL_MOTIVO} className="shrink-0 text-(length:--text-sm) text-(--color-ink-faint)">
          {MOTIVO_LIVE_SIN_EDITAR}
        </p>
      ) : null}
      <Button
        type="button"
        variant="outline"
        className="min-h-11 shrink-0 md:min-h-8"
        disabled={!texto.editado}
        onClick={texto.volverAlTextoBase}
      >
        Volver al texto base
      </Button>
    </>
  )
  return (
    <div className="grid min-h-0 grid-rows-[minmax(0,1fr)_auto] gap-2 p-3">
      <label htmlFor={ID_DEL_TEXTO} className="sr-only">
        Texto para compartir
      </label>
      {redactando ? (
        <Skeleton
          aria-busy="true"
          aria-label="El asistente está redactando"
          className="size-full"
        />
      ) : (
        <Textarea
          id={ID_DEL_TEXTO}
          value={texto.visible}
          readOnly={live}
          aria-describedby={live ? ID_DEL_MOTIVO : undefined}
          onChange={(evento) => {
            texto.escribir(evento.target.value)
          }}
          // El alto es el del área: lo largo se desplaza por dentro.
          className="[field-sizing:fixed] size-full resize-none overflow-y-auto"
        />
      )}
      {asistente === undefined ? (
        <div className="flex min-w-0 flex-wrap items-center gap-2">{antes}</div>
      ) : (
        asistente(antes)
      )}
    </div>
  )
}
