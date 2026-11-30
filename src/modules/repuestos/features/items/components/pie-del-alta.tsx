'use client'

import { useState } from 'react'
import { Button } from '@/shared/ui/button'
import { ConfirmarDescarte } from '@/shared/ui/confirmar-descarte'
import { PieConSalida } from '@/shared/ui/pie-con-salida'

type Props = {
  enCurso: boolean
  llena: boolean
  // Hay algo escrito que «Listo» perdería: pregunta en el mismo pie.
  escrito: boolean
  alAgregarYSeguir: () => void
  alDescartar: () => void
  alCerrar: () => void
}

// Los botones de «Agregar ítem», siempre a la vista al pie. «Listo» cierra (con algo escrito, pregunta aquí mismo); «Agregar y seguir» es Ctrl/Cmd+Enter; «Agregar ítem» envía el formulario (Enter).
export function PieDelAlta({
  enCurso,
  llena,
  escrito,
  alAgregarYSeguir,
  alDescartar,
  alCerrar,
}: Props) {
  const [preguntando, setPreguntando] = useState(false)
  return (
    <PieConSalida className="sticky -bottom-4 -mx-4 -mb-4 flex flex-wrap justify-end gap-2 border-t border-(--color-line) bg-(--color-surface) p-4">
      {preguntando ? (
        <ConfirmarDescarte
          alSeguir={() => {
            setPreguntando(false)
          }}
          alDescartar={alDescartar}
        />
      ) : (
        <>
          <Button
            variant="ghost"
            onClick={() => {
              if (escrito) {
                setPreguntando(true)
              } else {
                alCerrar()
              }
            }}
            disabled={enCurso}
          >
            Listo
          </Button>
          <Button
            variant="outline"
            onClick={alAgregarYSeguir}
            disabled={enCurso || llena}
            aria-keyshortcuts="Control+Enter Meta+Enter"
          >
            Agregar y seguir
          </Button>
          <Button type="submit" disabled={enCurso || llena}>
            {enCurso ? 'Agregando…' : 'Agregar ítem'}
          </Button>
        </>
      )}
    </PieConSalida>
  )
}
