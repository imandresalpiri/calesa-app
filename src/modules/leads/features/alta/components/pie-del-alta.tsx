'use client'

import { Button } from '@/shared/ui/button'
import { ConfirmarDescarte } from '@/shared/ui/confirmar-descarte'
import type { CierreConCambios } from '@/shared/ui/use-cierre-con-cambios'

type Props = {
  idFormulario: string
  enCurso: boolean
  // Cerrar con algo escrito pregunta acá mismo, en el pie (un diálogo de confirmación sería un modal sobre otro).
  salida: CierreConCambios
}

// El pie de «Nuevo lead»: «Cancelar» y el único botón, «Crear lead» (el envío del formulario: también Enter en un campo), que abre «Lead
// creado». `Ctrl/Cmd+S` guarda y deja el alta vacía para el siguiente; `Ctrl/Cmd+Enter` guarda y va a anotar el primer seguimiento.
export function PieDelAlta({ idFormulario, enCurso, salida }: Props) {
  if (salida.confirmando) {
    return <ConfirmarDescarte alSeguir={salida.seguir} alDescartar={salida.descartar} />
  }
  return (
    <div className="flex flex-wrap justify-end gap-2 max-sm:[&>button]:min-w-fit max-sm:[&>button]:flex-1">
      <Button variant="ghost" onClick={salida.intentarCerrar} disabled={enCurso}>
        Cancelar
      </Button>
      <Button type="submit" form={idFormulario} disabled={enCurso}>
        {enCurso ? 'Guardando…' : 'Crear lead'}
      </Button>
    </div>
  )
}
