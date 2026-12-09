'use client'

import { useId } from 'react'
import { Button } from '@/shared/ui/button'
import { ConfirmarDescarte } from '@/shared/ui/confirmar-descarte'
import type { CierreConCambios } from '@/shared/ui/use-cierre-con-cambios'

type Props = {
  idFormulario: string
  enCurso: boolean
  // Cerrar con algo escrito pregunta acá mismo, en el pie (un diálogo de confirmación sería un modal sobre otro). Nulo mientras no hay
  // formulario: «Cancelar» cierra (`alCancelar`) y el botón espera apagado.
  salida: CierreConCambios | null
  alCancelar?: () => void
  // «Crear lead» o, en la edición, «Guardar cambios».
  etiqueta?: string
  // Por qué no se puede guardar ahora (en la edición, sin conexión o con un teléfono extra a medio escribir): el botón se apaga y lo dice al lado.
  motivo?: string | null
}

// El pie del modal de un lead: «Cancelar» y el único botón, el envío del formulario (también Enter en un campo). En el alta es «Crear lead», que
// abre «Lead creado»; `Ctrl/Cmd+S` guarda y deja el alta vacía para el siguiente y `Ctrl/Cmd+Enter` guarda y va a anotar el primer seguimiento.
export function PieDelAlta(props: Props) {
  const {
    idFormulario,
    enCurso,
    salida,
    alCancelar,
    etiqueta = 'Crear lead',
    motivo = null,
  } = props
  const idMotivo = useId()
  if (salida?.confirmando) {
    return <ConfirmarDescarte alSeguir={salida.seguir} alDescartar={salida.descartar} />
  }
  return (
    <div className="flex flex-wrap justify-end gap-2 max-sm:w-full max-sm:[&>button]:min-w-fit max-sm:[&>button]:flex-1">
      {motivo ? (
        <p
          id={idMotivo}
          className="w-full text-(length:--text-sm) text-(--color-ink-soft) sm:me-auto sm:w-auto sm:self-center"
        >
          {motivo}
        </p>
      ) : null}
      <Button variant="ghost" onClick={salida?.intentarCerrar ?? alCancelar} disabled={enCurso}>
        Cancelar
      </Button>
      <Button
        type="submit"
        form={idFormulario}
        disabled={enCurso || salida === null || motivo !== null}
        aria-describedby={motivo ? idMotivo : undefined}
      >
        {enCurso ? 'Guardando…' : etiqueta}
      </Button>
    </div>
  )
}
