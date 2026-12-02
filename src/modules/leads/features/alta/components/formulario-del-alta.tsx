'use client'

import { useMemo } from 'react'
import { Aviso } from '@/shared/ui/aviso'
import { Button } from '@/shared/ui/button'
import type { LecturaDelAcomodo } from '../../../entities/acomodo-del-alta'
import { aplicarElAcomodo } from '../../../entities/aplicar-el-acomodo'
import type { CampoDeLead } from '../../../entities/campo'
import type { AltaDeLead } from '../hooks/use-alta-de-lead'
import { ControlDelAlta, type PropsDeLosControles } from './controles'
import { RejillaDelAlta } from '@/shared/ui/acomodo/rejilla-del-alta'

type Props = PropsDeLosControles & {
  id: string
  campos: readonly CampoDeLead[]
  // El acomodo guardado (o el de fábrica): qué tarjetas, dónde y con qué controles.
  acomodo: LecturaDelAcomodo
}

// Lo que pasa con el guardado, dicho arriba del formulario: sin conexión, esperando para reintentar, o un rechazo que no es de ningún campo.
function Avisos({ alta }: { alta: AltaDeLead }) {
  return (
    <>
      {alta.enLinea ? null : (
        <Aviso tono="aviso">
          {alta.esperandoConexion
            ? 'No hay conexión. Lo que escribiste sigue acá y se va a guardar solo cuando vuelva.'
            : 'No hay conexión. Puedes seguir escribiendo: se guarda cuando vuelva.'}
        </Aviso>
      )}
      {alta.enLinea && alta.esperandoConexion ? (
        <Aviso tono="aviso">
          <p>No pudimos llegar al servidor. Lo que escribiste sigue acá.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2 min-h-11 md:min-h-7"
            onClick={() => void alta.crear()}
            disabled={alta.enCurso}
          >
            Reintentar
          </Button>
        </Aviso>
      ) : null}
      {alta.aviso ? <Aviso tono="peligro">{alta.aviso}</Aviso> : null}
    </>
  )
}

// El formulario de «Nuevo lead»: las tarjetas del acomodo (`aplicarElAcomodo()`), cada una en su lugar de la rejilla de 12 desde 64 rem de ancho del
// formulario, y debajo en una columna (también al 200 %). El orden del DOM es el de lectura: el foco al primer error lo sigue. Enter en un campo es
// «Crear lead».
export function FormularioDelAlta({ id, campos, acomodo, ...props }: Props) {
  const { alta, contexto } = props
  const { puede, maximo } = contexto.telefonosExtra
  const telefonosExtra = puede && maximo > 0
  const tarjetas = useMemo(
    () => aplicarElAcomodo(acomodo, campos, { telefonosExtra }),
    [acomodo, campos, telefonosExtra],
  )
  return (
    <form
      id={id}
      noValidate
      className="@container/alta grid gap-4"
      onSubmit={(evento) => {
        evento.preventDefault()
        void alta.crear('modal')
      }}
    >
      <Avisos alta={alta} />
      <RejillaDelAlta
        tarjetas={tarjetas}
        dibujarControl={(control) => <ControlDelAlta control={control} {...props} />}
      />
    </form>
  )
}
